'use strict';

/**
 * @property {number} id
 * @property {Date} createdAt
 * @property {Date} updatedAt
 */
export class BaseEntity {

  constructor() {
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  touch() {
    this.updatedAt = new Date();
  }


  toJSON() {
    return {
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}