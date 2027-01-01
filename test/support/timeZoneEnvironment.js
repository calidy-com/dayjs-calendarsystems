const { TestEnvironment } = require("jest-environment-node");

/**
 * Gives a test file `setTimeZone()`. Tests only see a copy of `process.env`, and
 * changing TZ there has no effect on dates.
 */
module.exports = class TimeZoneEnvironment extends TestEnvironment {
  async setup() {
    await super.setup();
    this.originalZone = process.env.TZ;
    this.global.setTimeZone = (zone) => {
      process.env.TZ = zone;
    };
  }

  async teardown() {
    if (this.originalZone === undefined) delete process.env.TZ;
    else process.env.TZ = this.originalZone;
    await super.teardown();
  }
};
