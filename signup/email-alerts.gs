// Google Apps Script, owned by karthik@hfxsold.com (script.google.com). This file is a copy for reference.
// Every 5 minutes it emails new requests from the website's contact form. Run setUp once to start it.
// Project settings must show appsscript.json with these scopes:
//   https://www.googleapis.com/auth/datastore, https://www.googleapis.com/auth/script.send_mail,
//   https://www.googleapis.com/auth/script.external_request, https://www.googleapis.com/auth/script.scriptapp
const PROJECT = 'hfxsold-exp';
const TO = 'karthik@hfxsold.com';

function setUp() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('last')) props.setProperty('last', new Date().toISOString());
  ScriptApp.newTrigger('emailNewRequests').timeBased().everyMinutes(5).create();
  emailNewRequests();
}

function emailNewRequests() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const query = { structuredQuery: {
      from: [{ collectionId: 'requests' }],
      where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN', value: { timestampValue: props.getProperty('last') } } },
      orderBy: [{ field: { fieldPath: 'at' } }], limit: 20 } };
    const answer = UrlFetchApp.fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`, {
      method: 'post', contentType: 'application/json', payload: JSON.stringify(query),
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': PROJECT } });
    JSON.parse(answer.getContentText()).filter(x => x.document).forEach(({ document: { fields: f } }) => {
      const v = k => (f[k] && f[k].stringValue) || '', line = k => v(k).replace(/\s+/g, ' ');
      MailApp.sendEmail({ to: TO, replyTo: line('email'), name: 'HFX Sold website',
        subject: `New request: ${line('topic')} (${line('name')})`,
        body: `${line('name')} sent a request from the website.\n\nInterested in: ${line('topic')}\nEmail: ${line('email')}\nPhone: ${line('phone') || 'not given'}\nCame from: ${line('from')}\n\n${v('message')}\n\nReply to this email to answer ${line('name')}.\nAll requests: https://exp.hfxsold.com/stats/#requests` });
      props.setProperty('last', f.at.timestampValue); // after sending, so nothing is skipped if an email fails
    });
  } finally { lock.releaseLock() }
}
