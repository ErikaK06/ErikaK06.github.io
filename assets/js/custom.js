
(function () {
  "use strict";

  const form = document.getElementById("contactForm");
  if (!form) return; // šis puslapis neturi kontaktų formos

  const submitBtn = document.getElementById("submitBtn");
  const clearBtn = document.getElementById("clearBtn");
  const resultBox = document.getElementById("formResult");

  /* ------------------------------------------------------------------
   * Laukų aprašai
   * ------------------------------------------------------------------ */
  const NAME_REGEX = /^[\p{L}]+(?:[ '’-][\p{L}]+)*$/u; // tik raidės (+ tarpas, brūkšnelis, apostrofas tarp žodžių)
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const fields = {
    firstName: document.getElementById("firstName"),
    lastName: document.getElementById("lastName"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    address: document.getElementById("address"),
    q1: document.getElementById("q1"),
    q2: document.getElementById("q2"),
    q3: document.getElementById("q3")
  };

  // Kiekvienas validatorius grąžina klaidos tekstą arba "" jei laukas teisingas.
  const validators = {
    firstName: (v) => validateName(v, "Vardas"),
    lastName: (v) => validateName(v, "Pavardė"),
    email: (v) => {
      if (!v.trim()) return "El. pašto laukas negali būti tuščias.";
      if (!EMAIL_REGEX.test(v.trim())) return "Įveskite teisingą el. pašto adresą (pvz., vardas@pastas.lt).";
      return "";
    },
    phone: (v) => {
      if (!v.trim()) return "Telefono numerio laukas negali būti tuščias.";
      const local = getLocalPhoneDigits(v);
      if (local.length > 0 && local[0] !== "6") return "Lietuviškas mobilusis numeris turi prasidėti 6 (+370 6xx xxxxx).";
      if (local.length < 8) return "Numeris neišsamus. Formatas: +370 6xx xxxxx.";
      return "";
    },
    address: (v) => (v.trim() ? "" : "Adreso laukas negali būti tuščias."),
    q1: validateRating,
    q2: validateRating,
    q3: validateRating
  };

  function validateName(v, label) {
    const value = v.trim();
    if (!value) return label + " negali būti tuščias.";
    if (!NAME_REGEX.test(value)) return label + " gali sudaryti tik raidės.";
    return "";
  }

  function validateRating(v) {
    const value = String(v).trim();
    if (!value) return "Įveskite įvertinimą nuo 1 iki 10.";
    const num = Number(value);
    if (!Number.isInteger(num) || num < 1 || num > 10) return "Vertė turi būti sveikas skaičius nuo 1 iki 10.";
    return "";
  }

  /* ------------------------------------------------------------------
   * Klaidų rodymas (realiu laiku)
   * ------------------------------------------------------------------ */
  const touched = {}; // kuriuose laukuose vartotojas jau kažką darė – tik tada rodome klaidą

  function showError(name, message) {
    const input = fields[name];
    const errorBox = document.getElementById(name + "-error");
    if (message) {
      input.classList.add("is-invalid");
      input.classList.remove("is-valid");
      input.setAttribute("aria-invalid", "true");
      errorBox.textContent = message;
    } else {
      input.classList.remove("is-invalid");
      input.classList.add("is-valid");
      input.removeAttribute("aria-invalid");
      errorBox.textContent = "";
    }
  }

  function resetFieldState(name) {
    const input = fields[name];
    input.classList.remove("is-invalid", "is-valid");
    input.removeAttribute("aria-invalid");
    document.getElementById(name + "-error").textContent = "";
    touched[name] = false;
  }

  function validateField(name) {
    const message = validators[name](fields[name].value);
    if (touched[name]) showError(name, message);
    return message === "";
  }

  // Ar visa forma teisinga (be klaidų rodymo) – naudojama mygtukui „Siųsti“.
  function isFormValid() {
    return Object.keys(fields).every((name) => validators[name](fields[name].value) === "");
  }

  function updateSubmitState() {
    submitBtn.disabled = !isFormValid();
  }

  /* ------------------------------------------------------------------
   * Telefono numerio formatavimas: +370 6xx xxxxx
   * ------------------------------------------------------------------ */

  // Grąžina tik vietinius skaitmenis be šalies kodo (maks. 8). Pirmas skaitmuo tikrinamas validatoriuje (turi būti 6).
  function getLocalPhoneDigits(value) {
    let digits;
    if (value.trim().startsWith("+370")) {
      // jau suformatuotas numeris – atmetame automatiškai pridėtą prefiksą
      digits = value.trim().slice(4).replace(/\D/g, "");
    } else {
      digits = value.replace(/\D/g, "");
      // įklijuotas numeris su šalies kodu (370xxxxxxxx)
      if (digits.length > 8 && digits.startsWith("370")) digits = digits.slice(3);
    }
    return digits.slice(0, 8); // apribojame ilgį
  }

  function formatPhone(value) {
    const local = getLocalPhoneDigits(value);
    if (!local) return "";
    let out = "+370 " + local.slice(0, 3);
    if (local.length > 3) out += " " + local.slice(3);
    return out;
  }

  // Neleidžiame įvesti ne skaitmenų (raidžių ir kt. simbolių).
  fields.phone.addEventListener("beforeinput", (e) => {
    if (e.data && /\D/.test(e.data) && e.inputType === "insertText") {
      e.preventDefault();
    }
  });

  fields.phone.addEventListener("input", () => {
    fields.phone.value = formatPhone(fields.phone.value);
  });

  /* ------------------------------------------------------------------
   * Įvykių klausytojai laukams
   * ------------------------------------------------------------------ */
  Object.keys(fields).forEach((name) => {
    touched[name] = false;
    const input = fields[name];

    input.addEventListener("input", () => {
      touched[name] = true;
      validateField(name);
      updateSubmitState();
    });

    input.addEventListener("blur", () => {
      touched[name] = true;
      validateField(name);
      updateSubmitState();
    });
  });

  /* ------------------------------------------------------------------
   * Formos išsiuntimas: duomenų surinkimas, konsolė, rodymas puslapyje
   * ------------------------------------------------------------------ */
  form.addEventListener("submit", (event) => {
    event.preventDefault(); // puslapis nebus perkraunamas

    // Dar kartą patikriname viską (ir parodome klaidas, jei kas nors praslydo)
    let ok = true;
    Object.keys(fields).forEach((name) => {
      touched[name] = true;
      if (!validateField(name)) ok = false;
    });
    if (!ok) {
      updateSubmitState();
      return;
    }

    // 4b. Surenkame visas formos laukų reikšmes į JavaScript objektą
    const formData = {
      vardas: fields.firstName.value.trim(),
      pavarde: fields.lastName.value.trim(),
      email: fields.email.value.trim(),
      telefonas: fields.phone.value.trim(),
      adresas: fields.address.value.trim(),
      klausimas1: Number(fields.q1.value),
      klausimas2: Number(fields.q2.value),
      klausimas3: Number(fields.q3.value)
    };

    // 4c. Išvedame objektą į naršyklės konsolę
    console.log(formData);

    // 5. 3 klausimų įvertinimų vidurkis
    const average = (formData.klausimas1 + formData.klausimas2 + formData.klausimas3) / 3;
    formData.vidurkis = Number(average.toFixed(1));

    // 4d. Rodome rezultatą puslapyje, formos apačioje
    renderResult(formData, average);
  });

  function renderResult(data, average) {
    resultBox.textContent = ""; // išvalome ankstesnį rezultatą

    const addLine = (label, value, isLink) => {
      const p = document.createElement("p");
      p.className = "result-line";
      p.appendChild(document.createTextNode(label + ": "));
      if (isLink) {
        const a = document.createElement("a");
        a.href = "mailto:" + value;
        a.textContent = value;
        p.appendChild(a);
      } else {
        p.appendChild(document.createTextNode(value));
      }
      resultBox.appendChild(p);
    };

    // Naudojame textContent / createTextNode, kad vartotojo tekstas nebūtų vykdomas kaip HTML
    addLine("Vardas", data.vardas);
    addLine("Pavardė", data.pavarde);
    addLine("El. paštas", data.email, true);
    addLine("Tel. Numeris", data.telefonas);
    addLine("Adresas", data.adresas);
    addLine("Klausimas 1", String(data.klausimas1));
    addLine("Klausimas 2", String(data.klausimas2));
    addLine("Klausimas 3", String(data.klausimas3));

    // 5. Vidurkis formatu „Vardas Pavardė: vidurkis“
    const avg = document.createElement("p");
    avg.className = "result-line result-average";
    avg.textContent = data.vardas + " " + data.pavarde + ": " + average.toFixed(1);
    resultBox.appendChild(avg);

    resultBox.hidden = false;
  }

  /* ------------------------------------------------------------------
   * Mygtukas „Išvalyti“ (papildoma užduotis 3)
   * ------------------------------------------------------------------ */
  clearBtn.addEventListener("click", () => {
    form.reset(); // grąžina formą į pradinę būseną be puslapio perkrovimo
    Object.keys(fields).forEach(resetFieldState);
    resultBox.textContent = "";
    resultBox.hidden = true;
    updateSubmitState(); // mygtukas „Siųsti“ vėl neaktyvus
    fields.firstName.focus();
  });

  // Pradinė būsena: „Siųsti“ neaktyvus, kol visi laukai neužpildyti teisingai
  updateSubmitState();
})();