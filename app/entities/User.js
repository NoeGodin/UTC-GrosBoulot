'use strict';

import { BaseEntity } from './BaseEntity.js';

/**
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} email
 * @property {string} password
 * @property {string} phoneNumber
 * @property {string} role
 * @property {string} status
 * @extends BaseEntity
 */
export class User extends BaseEntity {

  /**
   * @param {string} firstName
   * @param {string} lastName
   * @param {string} email
   * @param {string} password
   * @param {string} phoneNumber
   * @param {string} role
   *
   */
  constructor(firstName, lastName, email, password, role, phoneNumber) {
    super();
    this.firstName = firstName;
    this.lastName = lastName;
    this.email = email;
    this.password = password;
    this.phoneNumber = phoneNumber;
    this.role = role; // "CANDIDATE", "RECRUITER", "ADMIN"
    this.status = 'INACTIF';
  }

  toJSON() {
    return {
      ...super.toJSON(),
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      password: this.password,
      phoneNumber: this.phoneNumber,
      role: this.role,
      status: this.status,
    };
  }

}