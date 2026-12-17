export type WorkflowRole = 'admin' | 'engineer' | 'field_staff';
export type WorkOrderStatus =
  | 'approved'
  | 'assigned'
  | 'in_progress'
  | 'proof_submitted'
  | 'closed';

export interface ImageEvidence {
  name: string;
  type: string;
  size: number;
  file?: File;
}

export interface WorkOrderEvent {
  status: WorkOrderStatus;
  note: string;
  actor: string;
  createdAt: string;
}

export interface WorkOrderRecord {
  id: string;
  issueId: string;
  recommendationId: string;
  assetId: string;
  status: WorkOrderStatus;
  assignedTo: string | null;
  description: string;
  afterPhotoName: string | null;
  afterPhoto: ImageEvidence | null;
  events: WorkOrderEvent[];
}

export type WorkOrderAction =
  | { type: 'assign'; assignedTo: string; comment?: string; at?: string }
  | { type: 'start'; comment?: string; at?: string }
  | { type: 'submit-proof'; photo: ImageEvidence; comment: string; at?: string }
  | { type: 'verify'; comment: string; at?: string };

export type RecommendationStatus = 'pending' | 'approved' | 'rejected';

export class WorkflowError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkflowError';
  }
}

export function validateImageEvidence(file: ImageEvidence | null): string | null {
  if (!file) return 'Choose an image to continue.';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return 'Use a JPEG, PNG or WebP image.';
  }
  if (file.size < 1 || file.size > 10 * 1024 * 1024) {
    return 'The image must be smaller than 10 MB.';
  }
  return null;
}

export function decideRecommendation(
  status: RecommendationStatus,
  decision: 'approve' | 'reject',
  role: WorkflowRole,
  comment: string,
): RecommendationStatus {
  if (role !== 'engineer') {
    throw new WorkflowError('Only an engineer can approve or reject recommendations.');
  }
  if (status !== 'pending') {
    throw new WorkflowError('This recommendation already has a decision.');
  }
  if (!comment.trim()) {
    throw new WorkflowError('Add a decision comment before continuing.');
  }
  return decision === 'approve' ? 'approved' : 'rejected';
}

export function transitionWorkOrder(
  workOrder: WorkOrderRecord,
  action: WorkOrderAction,
  role: WorkflowRole,
  actor: string,
): WorkOrderRecord {
  const at = action.at ?? new Date().toISOString();
  let nextStatus: WorkOrderStatus;
  let note: string;
  let afterPhotoName = workOrder.afterPhotoName;
  let afterPhoto = workOrder.afterPhoto;

  if (action.type === 'assign') {
    if (role !== 'engineer' || workOrder.status !== 'approved') {
      throw new WorkflowError('Only an engineer can assign an approved work order.');
    }
    if (!action.assignedTo.trim()) {
      throw new WorkflowError('Choose a field staff member to assign this work order.');
    }
    nextStatus = 'assigned';
    note = action.comment?.trim() || `Assigned to ${action.assignedTo.trim()}.`;
  } else if (action.type === 'start') {
    if (role !== 'field_staff' || workOrder.status !== 'assigned') {
      throw new WorkflowError('Only assigned field staff can start this work order.');
    }
    if (workOrder.assignedTo !== actor) {
      throw new WorkflowError('This work order is assigned to another field staff member.');
    }
    nextStatus = 'in_progress';
    note = action.comment?.trim() || 'Work started.';
  } else if (action.type === 'submit-proof') {
    if (role !== 'field_staff' || workOrder.status !== 'in_progress') {
      throw new WorkflowError('Only assigned field staff can submit proof for work in progress.');
    }
    if (workOrder.assignedTo !== actor) {
      throw new WorkflowError('This work order is assigned to another field staff member.');
    }
    const fileError = validateImageEvidence(action.photo);
    if (fileError) throw new WorkflowError(fileError);
    if (!action.comment.trim()) {
      throw new WorkflowError('Add a work note with the after photo.');
    }
    nextStatus = 'proof_submitted';
    afterPhotoName = action.photo.name;
    afterPhoto = action.photo;
    note = `${action.comment.trim()} · After photo: ${action.photo.name}`;
  } else {
    if (role !== 'engineer' || workOrder.status !== 'proof_submitted') {
      throw new WorkflowError('Only an engineer can verify submitted proof.');
    }
    if (!workOrder.afterPhotoName) {
      throw new WorkflowError('An after photo is required before closing this work order.');
    }
    if (!action.comment.trim()) {
      throw new WorkflowError('Add a verification comment before closing this work order.');
    }
    nextStatus = 'closed';
    note = action.comment.trim();
  }

  return {
    ...workOrder,
    status: nextStatus,
    assignedTo: action.type === 'assign' ? action.assignedTo.trim() : workOrder.assignedTo,
    afterPhotoName,
    afterPhoto,
    events: [...workOrder.events, { status: nextStatus, note, actor, createdAt: at }],
  };
}
