'use strict';

import { BaseEntity } from './BaseEntity.js';

/**
 * @property {number} id
 * @property {number} organisationSiren
 * @property {string} title
 * @property {string} positionStatus
 * @property {string} manager
 * @property {string} jobType
 * @property {string} location
 * @property {string} workRhythm
 * @property {{min: number, max: number}} salaryRange
 * @property {string} description
 * @property {Offer[]} offers
 * @extends BaseEntity
 */
export class JobSheet extends BaseEntity {

  /**
   * @param {number} id
   * @param {number} organisationSiren
   * @param {string} title
   * @param {string} positionStatus
   * @param {string} manager
   * @param {string} jobType
   * @param {string} location
   * @param {string} workRhythm
   * @param {{min: number, max: number}} salaryRange
   * @param {string} description
   * @param {Offer[]} offers
   */
  constructor(id,organisationSiren, title, positionStatus, manager, jobType, location, workRhythm, salaryRange, description, offers = []) {
    super();
    this.id = id;
    this.organisationSiren = organisationSiren;
    this.title = title;
    this.positionStatus = positionStatus;
    this.manager = manager;
    this.jobType = jobType;
    this.location = location;
    this.workRhythm = workRhythm;
    this.salaryRange = salaryRange;
    this.description = description;
    this.offers = offers;
  }

  /**
   * @param {Offer} offer
   */
  addOffer(offer) {
    this.offers.push(offer);
  }

  /**
   * @returns {Object}
   */
  toJSON() {
    return {
      ...super.toJSON(),
      id: this.id,
      organisationSiren: this.organisationSiren,
      title: this.title,
      positionStatus: this.positionStatus,
      manager: this.manager,
      jobType: this.jobType,
      location: this.location,
      workRhythm: this.workRhythm,
      salaryRange: this.salaryRange,
      description: this.description,
      offers: this.offers.map((offer) => offer.toJSON()),
    };
  }
}
