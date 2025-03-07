'use strict';

import { BaseEntity } from './BaseEntity.js';
import { JobSheet } from './JobSheet.js';

/**
 * @property {number} id
 * @property {JobSheet} jobSheet
 * @property {string} state
 * @property {Date} validityDate
 * @property {string} indication
 * @property {string} name
 * @property {number} numberOfRequestedPieces
 * @extends BaseEntity
 */
export class Offer extends BaseEntity {

  /**
   * @param {number} id
   * @param {JobSheet} jobSheet
   * @param {string} state
   * @param {Date} validityDate
   * @param {string} indication
   * @param {number} numberOfRequestedPieces
   */
  constructor(id, jobSheet, state, validityDate,indication,numberOfRequestedPieces) {
    super();
    this.id = id;
    this.name = name;
    this.jobSheet = jobSheet;
    this.state = state;
    this.validityDate = validityDate;
    this.indication = indication;
    this.numberOfRequestedPieces = numberOfRequestedPieces;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      id: this.id,
      name: this.name,
      jobSheet: this.jobSheet,
      state: this.state,
      validityDate: this.validityDate,
      indication: this.indication,
      numberOfRequestedPieces: this.numberOfRequestedPieces
    };
  }

}