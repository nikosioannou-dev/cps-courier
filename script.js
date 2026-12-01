// Λίγη vanilla JS. Η σελίδα λειτουργεί και χωρίς αυτήν.
// (Η κλάση "js" στο <html> μπαίνει inline στο <head> για να μην «πεταρίζει» το μενού.)

document.addEventListener("DOMContentLoaded", () => {
  // Μενού για κινητό
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  // Τρέχον έτος στο footer
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Φόρμα επικοινωνίας
  // data-endpoint: URL που δέχεται POST (Formspree, Cloudflare Pages Function κ.λπ.)
  // Αν είναι κενό, ανοίγει mailto: προς το data-email.
  const form = document.querySelector(".contact-form");
  if (!form) return;
  const status = form.querySelector(".form-status");
  const say = (msg, kind) => {
    status.textContent = msg;
    status.className = "form-status " + (kind ? "is-" + kind : "");
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form.company && form.company.value) return; // honeypot

    const data = new FormData(form);
    const endpoint = form.dataset.endpoint;

    if (!endpoint) {
      const subject = encodeURIComponent("Νέο μήνυμα από " + data.get("name"));
      const body = encodeURIComponent(data.get("message") + "\n\n" + data.get("name") + " <" + data.get("email") + ">");
      window.location.href = "mailto:" + form.dataset.email + "?subject=" + subject + "&body=" + body;
      say("Ανοίγει το πρόγραμμα email σας…", "ok");
      return;
    }

    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    say("Αποστολή…");
    try {
      const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      say("Ευχαριστώ! Το μήνυμά σας στάλθηκε.", "ok");
    } catch {
      say("Κάτι πήγε στραβά. Δοκιμάστε ξανά ή στείλτε email στο " + form.dataset.email + ".", "error");
    } finally {
      button.disabled = false;
    }
  });
});
