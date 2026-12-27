'use strict';
// PeerEd - the made-up group the class map shows until the coordinator adds someone. Codes only, like every
// record here, and nobody in it is a real person. It is never saved: it lives on the screen, under the word
// "example", and the first participant the coordinator adds takes its place.

const { makeProfile } = require('./profile.js');

const student = (region, availability, subjects) => ({ role: 'student', region, availability, subjects });
const pupil = (region, availability, subjects, parentConsent) => ({ role: 'pupil', region, availability, subjects, parentConsent: parentConsent !== false });

const GROUP = [
  student('CENTER', ['SUN_16', 'MON_18', 'TUE_16'], ['MATH', 'CS']),
  student('CENTER', ['SUN_16'], ['MATH']),
  student('SOUTH', ['TUE_17', 'WED_17'], ['PHYSICS', 'ENGLISH']),
  pupil('CENTER', ['MON_18', 'TUE_18'], ['CS', 'MATH', 'HEBREW']),
  pupil('CENTER', ['SUN_16'], ['MATH', 'PHYSICS']),
  pupil('SOUTH', ['WED_17'], ['ENGLISH']),
  pupil('JERUSALEM', ['THU_16'], ['HISTORY'], false),
  student('NORTH', ['MON_17', 'THU_17'], ['BIOLOGY', 'CHEMISTRY']),
  pupil('NORTH', ['THU_17'], ['CHEMISTRY']),
  student('HAIFA', ['TUE_18', 'WED_18'], ['ENGLISH', 'HEBREW']),
  pupil('HAIFA', ['TUE_18'], ['HEBREW']),
  student('JERUSALEM', ['THU_16', 'SUN_18'], ['HISTORY', 'CIVICS']),
  student('TEL_AVIV', ['MON_16', 'WED_16'], ['PHYSICS', 'MATH']),
  pupil('TEL_AVIV', ['MON_17'], ['PHYSICS']),
  pupil('TEL_AVIV', ['WED_16'], ['PHYSICS']),
  student('TEL_AVIV', ['MON_16'], ['PHYSICS', 'BIOLOGY']),
  student('HAIFA', ['SUN_18'], ['CIVICS', 'HISTORY']),
  pupil('NORTH', ['SUN_18'], ['CIVICS'])
];

const people = () => GROUP.map(makeProfile);

module.exports = { people };
