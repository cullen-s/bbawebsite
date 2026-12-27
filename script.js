document.addEventListener("DOMContentLoaded", () => {
  // =========================================================================
  // Configuration & Constants
  // =========================================================================
  const MAX_FILES = 3;
  const MAX_TOTAL_BYTES = 25 * 1024 * 1024; // 25 MB total submission limit
  const FORMINIT_ENDPOINT = "https://forminit.com/f/1ueaaio24ah";
  const MIN_PARTY_COUNT = 1;
  const MAX_PARTY_COUNT = 100;

  // =========================================================================
  // Footer Year
  // =========================================================================
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // =========================================================================
  // Scroll-Reveal Animations
  // =========================================================================
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

  // =========================================================================
  // Service Selection & Bridal Party Visibility
  // =========================================================================
  const serviceSelect = document.getElementById("service");
  const partyGroup = document.getElementById("party-group");

  const bridalServices = [
    "Bridal Makeup",
    "Bridal Hair",
    "Bridal Hair and Makeup Bundle",
  ];

  /**
   * Shows or hides the bridal party checkboxes based on the selected service.
   * Clears any checked boxes when switching to a non-bridal service.
   */
  function updatePartyVisibility() {
    if (!serviceSelect || !partyGroup) return;
    const isBridal = bridalServices.includes(serviceSelect.value);
    partyGroup.hidden = !isBridal;

    // Clear checked boxes if a non-bridal service is selected
    if (!isBridal) {
      partyGroup
        .querySelectorAll('input[name="partyMembers"]')
        .forEach((cb) => (cb.checked = false));
    }
  }

  if (serviceSelect) {
    serviceSelect.addEventListener("change", updatePartyVisibility);
  }

  document.querySelectorAll("[data-service]").forEach((link) => {
    link.addEventListener("click", () => {
      const chosen = link.getAttribute("data-service");
      if (serviceSelect && chosen) {
        serviceSelect.value = chosen;
        updatePartyVisibility();
      }
    });
  });

  // =========================================================================
  // US Phone Auto-Formatting & E.164 Conversion
  // =========================================================================
  const phoneInput = document.getElementById("phone");

  /**
   * Extracts up to 10 US digits from raw input, stripping a leading country code "1"
   * when an 11-digit number is provided.
   */
  function extractUsTenDigits(rawValue) {
    let digits = (rawValue || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.startsWith("1")) {
      digits = digits.slice(1);
    }
    return digits.slice(0, 10);
  }

  /**
   * Formats raw phone input into ###-###-#### as the user types.
   */
  function formatUsPhone(rawValue) {
    const digits = extractUsTenDigits(rawValue);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  /**
   * Converts a US phone value to E.164 (+1##########).
   * Returns "" if blank, or null if incomplete/invalid.
   */
  function toE164UsPhone(rawValue) {
    const digits = extractUsTenDigits(rawValue);
    if (!digits) return "";
    if (digits.length !== 10) return null;
    return `+1${digits}`;
  }

  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      phoneInput.value = formatUsPhone(phoneInput.value);
      phoneInput.setCustomValidity("");
    });
  }

  // =========================================================================
  // File Upload Validation & Inquiry Form Submission
  // =========================================================================
  const partyCountInput = document.getElementById("partyCount");
  const photoInput = document.getElementById("photos");
  const fileListEl = document.getElementById("file-list");
  const form = document.getElementById("inquiry-form");
  const statusEl = document.getElementById("form-status");
  const submitBtn = document.getElementById("submit-btn");

  /**
   * Updates the form status banner text and color.
   */
  function setStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.style.color = isError ? "#8c3724" : "#285280";
    statusEl.textContent = message;
  }

  /**
   * Renders the list of selected inspiration photos and their sizes in KB.
   */
  function renderFileList(files) {
    if (!fileListEl) return;
    fileListEl.innerHTML = "";
    Array.from(files).forEach((file) => {
      const li = document.createElement("li");
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      li.textContent = `${file.name} (${sizeKb} KB)`;
      fileListEl.appendChild(li);
    });
  }

  /**
   * Validates selected files against count, MIME type, and total byte limit.
   */
  function validateFiles() {
    if (!photoInput) return true;
    const files = Array.from(photoInput.files || []);

    if (files.length > MAX_FILES) {
      setStatus(`Please select up to ${MAX_FILES} pictures only.`, true);
      return false;
    }

    const nonImage = files.find((file) => !file.type.startsWith("image/"));
    if (nonImage) {
      setStatus(
        `"${nonImage.name}" is not an image file. Please upload image files only.`,
        true
      );
      return false;
    }

    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      setStatus("Total photo size exceeds the 25 MB upload limit.", true);
      return false;
    }

    return true;
  }

  if (partyCountInput) {
    partyCountInput.addEventListener("input", () => {
      partyCountInput.setCustomValidity("");
    });
  }

  if (photoInput) {
    photoInput.addEventListener("change", () => {
      setStatus("", false);
      if (!validateFiles()) {
        photoInput.value = "";
        renderFileList([]);
        return;
      }
      renderFileList(photoInput.files);
    });
  }

  // Form submission -> Forminit multipart/form-data delivery
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (phoneInput) {
        phoneInput.value = formatUsPhone(phoneInput.value);
        const trimmedPhone = phoneInput.value.trim();
        if (trimmedPhone && toE164UsPhone(trimmedPhone) === null) {
          phoneInput.setCustomValidity(
            "Please enter a 10-digit US phone number (###-###-####)."
          );
        } else {
          phoneInput.setCustomValidity("");
        }
      }

      if (partyCountInput) {
        const rawPartyCount = partyCountInput.value.trim();
        if (rawPartyCount) {
          const count = Number(rawPartyCount);
          if (
            !Number.isInteger(count) ||
            count < MIN_PARTY_COUNT ||
            count > MAX_PARTY_COUNT
          ) {
            partyCountInput.setCustomValidity(
              `Please enter a number between ${MIN_PARTY_COUNT} and ${MAX_PARTY_COUNT}.`
            );
          } else {
            partyCountInput.setCustomValidity("");
          }
        } else {
          partyCountInput.setCustomValidity("");
        }
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      if (!validateFiles()) {
        return;
      }

      const formData = new FormData(form);

      // Convert US ###-###-#### to +1########## for Forminit, or omit if blank
      const e164Phone = phoneInput ? toE164UsPhone(phoneInput.value) : "";
      if (e164Phone) {
        formData.set("fi-sender-phone", e164Phone);
      } else {
        formData.delete("fi-sender-phone");
      }

      const venueInput = form.querySelector('[name="fi-text-venue"]');
      if (venueInput && !venueInput.value.trim()) {
        formData.set("fi-text-venue", "Not provided");
      }

      const rawPartyCount = partyCountInput ? partyCountInput.value.trim() : "";
      formData.set(
        "fi-text-partyCount",
        rawPartyCount ? String(Number(rawPartyCount)) : "Not specified"
      );

      const selectedParty = Array.from(
        form.querySelectorAll('input[name="partyMembers"]:checked')
      ).map((cb) => cb.value);

      formData.delete("partyMembers");
      formData.set(
        "fi-text-partyIncluded",
        selectedParty.length > 0 ? selectedParty.join(", ") : "None selected"
      );

      // Re-append at most MAX_FILES files under fi-file-photos[]
      formData.delete("fi-file-photos[]");
      if (photoInput && photoInput.files.length > 0) {
        Array.from(photoInput.files)
          .slice(0, MAX_FILES)
          .forEach((file) => {
            formData.append("fi-file-photos[]", file, file.name);
          });
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
      setStatus("", false);

      try {
        // Do NOT set Content-Type manually so the browser sets the multipart boundary
        const res = await fetch(FORMINIT_ENDPOINT, {
          method: "POST",
          headers: {
            Accept: "application/json",
          },
          body: formData,
        });

        const result = await res.json().catch(() => ({}));

        if (res.ok) {
          setStatus("Thank you! Your inquiry has been recieved. Please allow 24-48 hours for a response.", false);
          form.reset();
          renderFileList([]);
          updatePartyVisibility();
        } else {
          throw new Error(result.message || "Submission failed");
        }
      } catch (err) {
        setStatus(
          err.message && err.message !== "Submission failed"
            ? err.message
            : "Something went wrong. Please try again shortly.",
          true
        );
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Inquiry";
      }
    });
  }
});

// =========================================================================
// FAQ Accordion (Single-Open Behavior)
// =========================================================================
const faqItems = Array.from(document.querySelectorAll(".faq-item"));
faqItems.forEach((item) => {
  item.addEventListener("toggle", () => {
    if (!item.open) return;
    faqItems.forEach((other) => {
      if (other !== item) other.open = false;
    });
  });
});