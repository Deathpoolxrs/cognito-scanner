(async () => {
  const settings = await chrome.storage.sync.get({
    enableAlerts: false,
    enableAwsProbe: true,
  });

  const patterns = {
    userPoolId: /\b[a-z]{2}-[a-z]+-\d_[0-9A-Za-z]{8,}\b/g,
    identityPoolId: /\b[a-z]{2}-[a-z]+-\d:[0-9a-fA-F-]{36}\b/g,
    clientId: /\b[0-9a-z]{26}\b/g,
    cognitoDomain: /\b[a-z0-9-]+\.auth\.[a-z0-9-]+\.amazoncognito\.com\b/g,
    awsRegion: /\b(ap|us|eu|sa|ca|me)-[a-z]+-\d\b/g,
  };

  const results = {};
  const scannedJS = new Set();

  const add = (k, v) =>
    v && (results[k] = [...new Set([...(results[k] || []), ...v])]);
  const scan = (t) =>
    Object.entries(patterns).forEach(([k, r]) => add(k, t.match(r)));

  scan(document.documentElement.innerText);
  document
    .querySelectorAll("script:not([src])")
    .forEach((s) => s.innerText && scan(s.innerText));

  for (const s of document.querySelectorAll("script[src]")) {
    await new Promise((res) =>
      chrome.runtime.sendMessage({ type: "FETCH_JS", url: s.src }, (r) => {
        r?.success && scan(r.text);
        res();
      })
    );
  }

  let awsProbe = null;
  if (settings.enableAwsProbe && results.identityPoolId && results.awsRegion) {
    await new Promise((res) =>
      chrome.runtime.sendMessage(
        {
          type: "CHECK_IDENTITY_POOL",
          identityPoolId: results.identityPoolId[0],
          region: results.awsRegion[0],
        },
        (r) => {
          awsProbe = r;
          res();
        }
      )
    );
  }

  const risk =
    awsProbe?.unauthEnabled && results.identityPoolId
      ? "CRITICAL"
      : results.identityPoolId
      ? "HIGH"
      : "LOW";

  const finalResult = {
    url: location.href,
    results,
    risk,
    awsProbe,
  };

  await chrome.storage.local.set({ lastScan: finalResult });

  if (settings.enableAlerts && Object.keys(results).length > 0) {
    alert(`AWS Cognito detected\nRisk: ${risk}\nSee extension for details`);
  }
})();
