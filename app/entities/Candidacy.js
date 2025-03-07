'use strict';

import { BaseEntity } from './BaseEntity.js';

/**
 * @property {number} candidateId
 * @property {number} offerId
 * @property {Object[]} documents
 * @property {boolean} isComplete
 * @extends BaseEntity
 */
export class Candidacy extends BaseEntity {

  /**
   * @param {number} candidateId
   * @param {number} offerId
   * @param {Object[]} documents
   * @param {boolean} isComplete
   */
  constructor(candidateId, offerId, documents = [], isComplete = false) {
    super();
    this.candidateId = candidateId;
    this.offerId = offerId;
    this.documents = documents;
    this.isComplete = isComplete;
  }

  /**
   * Add a document to the candidacy
   * @param {string} type - Document type (e.g., CV, cover letter, ID, etc.)
   * @param {string} filePath - Path or reference to the stored document
   */
  addDocument(type, filePath) {
    this.documents.push({ type, filePath });
  }

  /**
   * @returns {Object}
   */
  toJSON() {
    return {
      ...super.toJSON(),
      candidateId: this.candidateId,
      offerId: this.offerId,
      documents: this.documents,
      isComplete: this.isComplete,
    };
  }
}