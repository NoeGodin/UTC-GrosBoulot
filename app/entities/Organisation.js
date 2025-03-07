'use strict';

import { BaseEntity } from './BaseEntity.js';

/**
 * @property {number} siren
 * @property {string} name
 * @property {string} type
 * @property {string} headOffice
 * @extends BaseEntity
 */
export class Organisation extends BaseEntity {

  /**
   * @param {number} siren
   * @param {string} name
   * @param {string} type
   * @param {string} headOffice
   */
  constructor(siren, name, type, headOffice) {
    super();
    this.siren = siren;
    this.name = name;
    this.type = type;
    this.headOffice = headOffice;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      siren: this.siren,
      name: this.name,
      type: this.type,
      headOffice: this.headOffice
    };
  }

}