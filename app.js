"use strict";

const menuToggle = document.querySelector("#menu-toggle");
const siteMenu = document.querySelector("#site-menu");
const contactForm = document.querySelector("#contact-form");
const submitButton = document.querySelector("#submit-button");
const submitLabel = document.querySelector("#submit-label");
const formStatus = document.querySelector("#form-status");

document.querySelector("#year").textContent = String(new Date().getFullYear());

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation menu" : "Close navigation menu");
  siteMenu.classList.toggle("hidden", isExpanded);
  siteMenu.classList.toggle("flex", !isExpanded);
  document.body.classList.toggle("menu-open", !isExpanded);
});

siteMenu.querySelectorAll(".menu-link").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    siteMenu.classList.add("hidden");
    siteMenu.classList.remove("flex");
    document.body.classList.remove("menu-open");
  });
});

const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);

document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formStatus.textContent = "";
  formStatus.className = "mt-4 min-h-5 text-sm";

  if (!contactForm.reportValidity()) {
    return;
  }

  const formData = new FormData(contactForm);
  const payload = {
    fullName: formData.get("fullName").trim(),
    email: formData.get("email").trim(),
    message: formData.get("message").trim(),
  };

  submitButton.disabled = true;
  submitLabel.textContent = "Sending…";

  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Your message could not be sent. Please try again.");
    }

    contactForm.reset();
    formStatus.textContent = "Thanks — your message is on its way. I’ll be in touch by email.";
    formStatus.classList.add("text-accent");
  } catch (error) {
    formStatus.textContent = error instanceof Error ? error.message : "Something went wrong. Please try again.";
    formStatus.classList.add("text-red-300");
  } finally {
    submitButton.disabled = false;
    submitLabel.textContent = "Send message";
  }
});
