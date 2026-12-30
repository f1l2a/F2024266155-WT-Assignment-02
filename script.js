const form = document.getElementById("admissionForm");
const submitBtn = document.getElementById("submitBtn");
const statusText = document.getElementById("status");
const output = document.getElementById("response");

// helpers to read the form
const value = (name) => form.elements[name].value;
const selectedInterests = () =>
  [...form.querySelectorAll('input[name="interests"]:checked')].map((box) => box.value);

function isAtLeast16(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const sixteenthBirthday = new Date(year + 16, month - 1, day);
  return sixteenthBirthday <= new Date();
}

// one rule per field: returns "" if valid, otherwise the error message
const rules = {
  fullName: () =>
    /^[A-Za-z ]+$/.test(value("fullName").trim()) ? "" : "Enter your name using letters and spaces only.",
  rollNumber: () =>
    /^F?\d+$/i.test(value("rollNumber").trim()) ? "" : "Enter digits, with an optional F at the start.",
  email: () =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email").trim()) ? "" : "Enter a valid email, like name@example.com.",
  mobile: () =>
    /^\d{11}$/.test(value("mobile").trim()) ? "" : "Enter exactly 11 digits, like 03001234567.",
  dob: () => {
    if (!value("dob")) return "Select your date of birth.";
    return isAtLeast16(value("dob")) ? "" : "You must be at least 16 years old.";
  },
  course: () => (value("course") ? "" : "Select a course."),
  gender: () => (value("gender") ? "" : "Select a gender."),
  interests: () => (selectedInterests().length ? "" : "Select at least one interest."),
  address: () =>
    value("address").trim().length >= 20 ? "" : "Write at least 20 characters.",
  password: () =>
    value("password").length >= 8 ? "" : "Use at least 8 characters.",
  confirmPassword: () => {
    if (!value("confirmPassword")) return "Re-enter your password.";
    return value("confirmPassword") === value("password") ? "" : "Passwords do not match.";
  },
  terms: () => (form.elements.terms.checked ? "" : "You must agree to the terms."),
};

function showError(field, message) {
  const box = form.querySelector(`[data-field="${field}"]`);
  box.classList.toggle("invalid", message !== "");
  box.querySelector(".error").textContent = message;
}

function validateField(field) {
  const message = rules[field]();
  showError(field, message);
  return message === "";
}

function clearResult() {
  statusText.textContent = "";
  statusText.className = "";
  output.textContent = "";
}

// once a field is marked wrong, re-check it while the user fixes it
form.addEventListener("input", (event) => {
  const box = event.target.closest("[data-field]");
  if (box.classList.contains("invalid")) validateField(box.dataset.field);
});

form.addEventListener("reset", () => {
  Object.keys(rules).forEach((field) => showError(field, ""));
  clearResult();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the normal page reload
  clearResult();

  // map() first so EVERY field gets checked, then see if all passed
  const results = Object.keys(rules).map(validateField);
  if (results.includes(false)) return;

  // confirmPassword is deliberately left out
  const data = {
    fullName: value("fullName").trim(),
    rollNumber: value("rollNumber").trim(),
    email: value("email").trim(),
    mobile: value("mobile").trim(),
    dateOfBirth: value("dob"),
    course: value("course"),
    gender: value("gender"),
    interests: selectedInterests(),
    address: value("address").trim(),
    password: value("password"),
    agreedToTerms: form.elements.terms.checked,
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";

  try {
    const response = await fetch("https://jsonplaceholder.typicode.com/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    // fetch does not throw on 404 or 500, so check it ourselves
    if (!response.ok) throw new Error(`Server replied with status ${response.status}`);

    const reply = await response.json();
    statusText.textContent = `Form submitted successfully (status ${response.status}).`;
    statusText.className = "success";
    output.textContent = JSON.stringify(reply, null, 2);
  } catch (error) {
    statusText.textContent = `Submission failed: ${error.message}`;
    statusText.className = "failure";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit";
  }
});
