import { validateImageEvidence } from './workflow';
import type { BridgeId } from '../data/bridges';

export type FieldRole = 'field_officer' | 'engineer' | 'manager';
export type WorkOrderStatus =
  | 'reported'
  | 'assigned'
  | 'in_progress'
  | 'proof_submitted'
  | 'verified'
  | 'closed';
export type WorkPriority = 'Routine' | 'Standard' | 'Urgent';
export type WorkSeverity = 'Routine' | 'Low' | 'Moderate' | 'High';

export interface StoredPhoto {
  name: string;
  type: 'image/jpeg' | 'image/png' | 'image/webp';
  size: number;
  dataUrl: string;
}

export interface FieldWorkEvent {
  status: WorkOrderStatus;
  action: string;
  note: string;
  actor: string;
  role: FieldRole | 'simulation';
  createdAt: string;
}

export interface FieldWorkOrder {
  id: string;
  bridgeId: BridgeId;
  partId: string;
  partName: string;
  summary: string;
  severity: WorkSeverity;
  priority: WorkPriority;
  status: WorkOrderStatus;
  assignedTo: string | null;
  dueDate: string;
  scenario: boolean;
  beforePhoto: StoredPhoto | null;
  afterPhoto: StoredPhoto | null;
  sendBackNote: string | null;
  createdAt: string;
  events: FieldWorkEvent[];
}

export type FieldAction =
  | { type: 'assign'; assignedTo: string; at?: string }
  | { type: 'start'; at?: string }
  | { type: 'submit-proof'; photo: StoredPhoto; comment: string; at?: string }
  | { type: 'verify'; comment: string; at?: string }
  | { type: 'send-back'; comment: string; at?: string }
  | { type: 'set-priority'; priority: WorkPriority; at?: string }
  | { type: 'close'; comment: string; at?: string };

export class FieldWorkflowError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FieldWorkflowError';
  }
}

export function canPerformFieldAction(
  order: FieldWorkOrder,
  role: FieldRole,
  action: FieldAction['type'],
  actor?: string,
): boolean {
  switch (action) {
    case 'assign':
      return role === 'engineer' && order.status === 'reported';
    case 'start':
      return role === 'field_officer'
        && order.status === 'assigned'
        && order.assignedTo === actor;
    case 'submit-proof':
      return role === 'field_officer'
        && order.status === 'in_progress'
        && order.assignedTo === actor;
    case 'verify':
    case 'send-back':
      return role === 'engineer'
        && order.status === 'proof_submitted'
        && order.afterPhoto !== null;
    case 'set-priority':
      return role === 'manager' && order.status !== 'closed';
    case 'close':
      return role === 'manager'
        && order.status === 'verified'
        && order.afterPhoto !== null;
  }
}

export function transitionFieldWork(
  order: FieldWorkOrder,
  action: FieldAction,
  role: FieldRole,
  actor: string,
): FieldWorkOrder {
  if (!canPerformFieldAction(order, role, action.type, actor)) {
    throw new FieldWorkflowError(`The ${role.replace('_', ' ')} role cannot ${action.type.replace('-', ' ')} this work order.`);
  }

  const at = action.at ?? new Date().toISOString();
  let status = order.status;
  let assignedTo = order.assignedTo;
  let priority = order.priority;
  let afterPhoto = order.afterPhoto;
  let sendBackNote: string | null = null;
  let note: string;

  switch (action.type) {
    case 'assign':
      if (!action.assignedTo.trim()) {
        throw new FieldWorkflowError('Choose a field officer before assigning this work order.');
      }
      assignedTo = action.assignedTo.trim();
      status = 'assigned';
      note = `Assigned to ${assignedTo}.`;
      break;
    case 'start':
      status = 'in_progress';
      note = 'Field work started.';
      break;
    case 'submit-proof': {
      const photoError = validateImageEvidence({
        name: action.photo.name,
        type: action.photo.type,
        size: action.photo.size,
      });
      if (photoError) throw new FieldWorkflowError(photoError);
      if (!action.photo.dataUrl.startsWith(`data:${action.photo.type};base64,`)) {
        throw new FieldWorkflowError('The compressed after photo is invalid. Choose the image again.');
      }
      if (!action.comment.trim()) {
        throw new FieldWorkflowError('Add a work note with the after photo.');
      }
      afterPhoto = action.photo;
      status = 'proof_submitted';
      note = `${action.comment.trim()} · After photo: ${action.photo.name}`;
      break;
    }
    case 'verify':
      if (!action.comment.trim()) {
        throw new FieldWorkflowError('Add an engineering verification note.');
      }
      status = 'verified';
      note = action.comment.trim();
      break;
    case 'send-back':
      if (!action.comment.trim()) {
        throw new FieldWorkflowError('Add a reason before sending work back.');
      }
      status = 'in_progress';
      sendBackNote = action.comment.trim();
      note = `Sent back for correction: ${sendBackNote}`;
      break;
    case 'set-priority':
      priority = action.priority;
      note = `Priority changed to ${priority}.`;
      break;
    case 'close':
      if (!action.comment.trim()) {
        throw new FieldWorkflowError('Add a manager close-out note.');
      }
      status = 'closed';
      note = action.comment.trim();
      break;
  }

  return {
    ...order,
    status,
    assignedTo,
    priority,
    afterPhoto,
    sendBackNote,
    events: [...order.events, {
      status,
      action: action.type,
      note,
      actor,
      role,
      createdAt: at,
    }],
  };
}
