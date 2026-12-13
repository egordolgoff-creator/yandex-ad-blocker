const toggle = document.getElementById("toggle");

async function refresh() {
  const enabled = await chrome.declarativeNetRequest.getEnabledRulesets();
  toggle.checked = enabled.includes("ads_networks");
}

toggle.addEventListener("change", async () => {
  if (toggle.checked) {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: ["ads_networks"]
    });
  } else {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      disableRulesetIds: ["ads_networks"]
    });
  }
});

refresh();