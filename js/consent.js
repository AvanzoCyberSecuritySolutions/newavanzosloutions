// Cookie consent. Google Analytics loads only after the visitor clicks "Accept".
(function () {
  var GA_ID = ""; // put this website's Google Analytics ID here to switch analytics on
  var KEY = "avanzo-cookie-consent"; // "accepted" or "rejected"
  var loaded = false;

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function loadAnalytics() {
    if (loaded || !GA_ID) return;
    loaded = true;
    window["ga-disable-" + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag("js", new Date());
    gtag("config", GA_ID);
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }

  function removeAnalyticsCookies() {
    window["ga-disable-" + GA_ID] = true;
    var host = location.hostname;
    var domains = ["", host, "." + host, "." + host.split(".").slice(-3).join("."), "." + host.split(".").slice(-2).join(".")];
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name.indexOf("_ga") !== 0 && name !== "_gid") return;
      domains.forEach(function (d) {
        document.cookie = name + "=; Max-Age=0; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }

  function save(choice) {
    try { localStorage.setItem(KEY, choice); } catch (e) {}
    close();
    if (choice === "accepted") {
      loadAnalytics();
    } else {
      removeAnalyticsCookies();
      if (loaded) location.reload(); // stop the script that is already running
    }
  }

  function close() {
    var el = document.getElementById("cookieBox");
    if (el) el.remove();
  }

  function open(showSettings) {
    close();
    var box = document.createElement("div");
    box.id = "cookieBox";
    box.className = "cookie-box";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Cookie choices");
    box.innerHTML = showSettings
      ? '<p><strong>Essential cookies</strong> (always on): needed for the site to work and stay secure.</p>' +
        '<p><label><input type="checkbox" id="cookieAnalytics"> <strong>Analytics cookies</strong> (off until switched on): help us understand which pages are useful. Provided by Google Analytics.</label></p>' +
        '<div class="cookie-actions"><button type="button" data-act="save">Save my choices</button></div>'
      : '<p>We use essential cookies to run this website. With your permission, we would also like to use analytics cookies to understand how visitors use the site. <a href="privacy.html">Privacy Policy</a></p>' +
        '<div class="cookie-actions"><button type="button" data-act="accept">Accept</button><button type="button" data-act="reject">Reject</button><button type="button" data-act="settings">Settings</button></div>';
    document.body.appendChild(box);
    var toggle = document.getElementById("cookieAnalytics");
    if (toggle) toggle.checked = read() === "accepted";
    box.addEventListener("click", function (e) {
      var act = e.target.getAttribute("data-act");
      if (act === "accept") save("accepted");
      if (act === "reject") save("rejected");
      if (act === "settings") open(true);
      if (act === "save") save(toggle.checked ? "accepted" : "rejected");
    });
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-cookie-settings]")) {
      e.preventDefault();
      open(true);
    }
  });

  if (read() === "accepted") loadAnalytics();
  else if (!read()) open(false);
})();
