'use strict';
// PeerEd - the ONE place for a contact channel. Nothing here is invented.
//   CONTACT     an email (name@host.tld) or an https link to a form. Empty = use ISSUE_FORM. Since 28.9
//               it is the Google Form "משוב על האפליקציות", pre-filled with PeerEd.
//   ISSUE_FORM  the Hebrew GitHub issue form of this repository (.github/ISSUE_TEMPLATE/pilot.yml). The repo is
//               private: only people given access can open it, everyone else gets GitHub's not-found page.
// A malformed value shows NO contact rather than a broken one. The link is only ever an <a href> the
// user clicks: the app itself still sends nothing anywhere (test/app-build.test.js).

var CONTACT = 'https://docs.google.com/forms/d/e/1FAIpQLSelVq7RR2cvFw06kFtNe7pUvoGRJqYlQ6C0TjcxQQQxOmAgNg/viewform?usp=pp_url&hl=iw&entry.1082034994=PeerEd';
var ISSUE_FORM = 'https://github.com/Swissystem7/PeerEd/issues/new?template=pilot.yml';

var EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
var HTTPS_RE = /^https:\/\/[^\s"'<>]+$/;

// -> { kind: 'email' | 'link' | 'issue', href, label } or null
function contactLink(contact, issueForm) {
  var c = typeof contact === 'string' ? contact.trim() : '';
  if (c !== '') {
    if (EMAIL_RE.test(c)) return { kind: 'email', href: 'mailto:' + c, label: c };
    if (HTTPS_RE.test(c)) return { kind: 'link', href: c, label: 'טופס יצירת קשר' };
    return null;
  }
  var f = typeof issueForm === 'string' ? issueForm.trim() : '';
  if (HTTPS_RE.test(f)) return { kind: 'issue', href: f, label: 'טופס פנייה ב-GitHub' };
  return null;
}

function isValidEmail(email) {
  return EMAIL_RE.test(email);
}

module.exports = {
  CONTACT: CONTACT,
  ISSUE_FORM: ISSUE_FORM,
  contactLink: contactLink,
  isValidEmail: isValidEmail
};
