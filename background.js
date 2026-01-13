chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "FETCH_JS") {
    fetch(msg.url)
      .then((r) => r.text())
      .then((t) => sendResponse({ success: true, text: t }))
      .catch((e) => sendResponse({ success: false, error: e.toString() }));
    return true;
  }

  if (msg.type === "CHECK_IDENTITY_POOL") {
    const { identityPoolId, region } = msg;

    fetch(`https://cognito-identity.${region}.amazonaws.com/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": "AWSCognitoIdentityService.GetId",
      },
      body: JSON.stringify({ IdentityPoolId: identityPoolId }),
    })
      .then((res) => res.json())
      .then((data) => {
        sendResponse({
          success: true,
          unauthEnabled: !!data.IdentityId,
          response: data,
        });
      })
      .catch((err) => sendResponse({ success: false, error: err.toString() }));

    return true;
  }
});
