const alerts = document.getElementById("alerts");
const awsProbe = document.getElementById("awsProbe");
const output = document.getElementById("output");

chrome.storage.sync.get({ enableAlerts: false, enableAwsProbe: true }, (s) => {
  alerts.checked = s.enableAlerts;
  awsProbe.checked = s.enableAwsProbe;
});

alerts.onchange = () =>
  chrome.storage.sync.set({ enableAlerts: alerts.checked });

awsProbe.onchange = () =>
  chrome.storage.sync.set({ enableAwsProbe: awsProbe.checked });

chrome.storage.local.get("lastScan", (data) => {
  if (!data.lastScan) return;

  const { results, risk } = data.lastScan;
  output.innerHTML = `
    <b>Risk:</b> ${risk}<br/>
    <b>User Pool:</b> ${results.userPoolId?.[0] || "-"}<br/>
    <b>Identity Pool:</b> ${results.identityPoolId?.[0] || "-"}<br/>
    <b>Client ID:</b> ${results.clientId?.[0] || "-"}<br/>
    <b>Region:</b> ${results.awsRegion?.[0] || "-"}
  `;
});
