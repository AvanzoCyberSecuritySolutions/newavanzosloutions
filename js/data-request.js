// Sends data requests to the Data Protection Officer through Web3Forms.
(function () {
  var KEY = "fe6bfa2f-d0b0-4521-bed4-4f509c52c8e6"; // delivers to dpo@avanzo.in
  var form = document.getElementById("dataRequestForm");
  var button = form.querySelector('[type="submit"]');
  var status = form.querySelector("[data-form-message]");

  function show(text, ok) {
    status.textContent = text;
    status.className = "form-status " + (ok ? "ok" : "error");
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var data = new FormData(form);
    var now = new Date();
    var reference = "DR-" + now.toISOString().slice(0, 10).replace(/-/g, "") + "-" +
      crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase();
    var days = data.get("request_type") === "Withdraw consent" ? 7 : 30;
    var due = new Date(now.getTime() + days * 86400000)
      .toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
    data.append("access_key", KEY);
    data.append("subject", "Data request " + reference);
    data.append("reference", reference);
    data.append("respond_by", due);
    data.append("consent_given_at", now.toISOString());

    button.disabled = true;
    button.textContent = "Submitting request\u2026";
    try {
      var response = await fetch("https://api.web3forms.com/submit", { method: "POST", body: data });
      var result = await response.json();
      if (!result.success) throw new Error(result.message);
      form.reset();
      show("Request received. Your reference is " + reference + ". Expected response by " + due + ". Please note these down.", true);
    } catch (error) {
      console.error("Form submission failed:", error);
      show("Sorry, this could not be sent. Please email dpo@avanzo.in.", false);
    } finally {
      button.disabled = false;
      button.textContent = "Send request";
    }
  });
})();
