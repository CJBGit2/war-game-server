import { ApplicationError } from './ApplicationError.js';

export class InternalError extends ApplicationError {
  constructor(message = 'Internal server error') {
    super(message, 500);
  }
}
