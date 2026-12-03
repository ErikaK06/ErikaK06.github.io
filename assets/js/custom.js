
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


/**
 * ======================================================================
 * JavaScript funkcijų taikymas – kompetencijų pažangos modulis (skills.html)
 * ======================================================================
 */
(function () {
  "use strict";

  const containers = {
    planned: document.getElementById("cardsPlanned"),
    learning: document.getElementById("cardsLearning"),
    done: document.getElementById("cardsDone")
  };
  if (!containers.planned) return; // ne kompetencijų pažangos puslapis

  /* ------------------------------------------------------------------
   * Duomenys
   * ------------------------------------------------------------------ */

  // 3 galimos būsenos
  const STATUSES = {
    planned: "Planuojama",
    learning: "Mokomasi",
    done: "Atlikta"
  };

  // 8 įgūdžiai (pavadinimas, būsena, XP 20–80). Bendra XP suma = 390 (≥ 300).
  const DEFAULT_SKILLS = [
    { id: 1, name: "FPGA / VHDL", icon: "bi-cpu", status: "planned", xp: 60 },
    { id: 2, name: "RTOS (FreeRTOS)", icon: "bi-diagram-3", status: "planned", xp: 50 },
    { id: 3, name: "PCB projektavimas (KiCad)", icon: "bi-motherboard", status: "learning", xp: 70 },
    { id: 4, name: "Signalų apdorojimas (Matlab)", icon: "bi-activity", status: "learning", xp: 40 },
    { id: 5, name: "IoT ir ryšio protokolai", icon: "bi-wifi", status: "learning", xp: 30 },
    { id: 6, name: "C/C++ programavimas", icon: "bi-code-slash", status: "done", xp: 80 },
    { id: 7, name: "Elektronikos schemos", icon: "bi-lightning-charge", status: "done", xp: 40 },
    { id: 8, name: "Matavimo įranga", icon: "bi-speedometer2", status: "done", xp: 20 }
  ];

  // Lygių ir rangų lentelė
  const LEVELS = [
    { level: 1, min: 0, rank: "Pradedantysis" },
    { level: 2, min: 50, rank: "Praktikantas" },
    { level: 3, min: 150, rank: "Specialistas" },
    { level: 4, min: 300, rank: "Profesionalas" }
  ];

  const STORAGE_KEY = "skillStatuses";

  // Dabartinė būsena (masyvas objektų)
  let skills = loadState();

  /* ------------------------------------------------------------------
   * Papildoma užduotis 1: Local Storage
   * ------------------------------------------------------------------ */

  // Išsaugo tik įgūdžių būsenas: { "1": "planned", ... }
  function saveState() {
    try {
      const data = {};
      skills.forEach((s) => (data[s.id] = s.status));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("Nepavyko išsaugoti į Local Storage:", e);
    }
  }

  // Atkuria būsenas; jei nieko nėra / duomenys sugadinti – naudoja pradines.
  function loadState() {
    const fresh = DEFAULT_SKILLS.map((s) => ({ ...s }));
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fresh;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return fresh;
      fresh.forEach((s) => {
        if (Object.prototype.hasOwnProperty.call(STATUSES, saved[s.id])) {
          s.status = saved[s.id];
        }
      });
    } catch (e) {
      console.warn("Nepavyko nuskaityti Local Storage, naudojamos pradinės būsenos:", e);
    }
    return fresh;
  }

  /* ------------------------------------------------------------------
   * Skaičiavimo funkcijos
   * ------------------------------------------------------------------ */

  // Bendras XP – skaičiuojami tik „Atlikta“ įgūdžiai
  function calculateXP() {
    return skills.filter((s) => s.status === "done").reduce((sum, s) => sum + s.xp, 0);
  }

  // Lygis ir rangas pagal XP
  function getLevelInfo(xp) {
    let index = 0;
    LEVELS.forEach((l, i) => {
      if (xp >= l.min) index = i;
    });
    return { current: LEVELS[index], next: LEVELS[index + 1] || null };
  }

  // Progresas (%) nuo einamojo lygio pradžios iki kito lygio ribos
  function calculateProgress(xp, info) {
    if (!info.next) return 100; // 4 lygis – maksimalus progresas
    const span = info.next.min - info.current.min;
    return Math.round(((xp - info.current.min) / span) * 100);
  }

  /* ------------------------------------------------------------------
   * Atvaizdavimo funkcijos (DOM)
   * ------------------------------------------------------------------ */

  // Sukuria vienos įgūdžio kortelės elementą
  function createCard(skill) {
    const card = document.createElement("article");
    card.className = "skill-card";

    const icon = document.createElement("div");
    icon.className = "skill-card-icon";
    const i = document.createElement("i");
    i.className = "bi " + skill.icon;
    icon.appendChild(i);

    const body = document.createElement("div");
    body.className = "skill-card-body";

    const title = document.createElement("h4");
    title.textContent = skill.name;

    const meta = document.createElement("div");
    meta.className = "skill-card-meta";
    const badge = document.createElement("span");
    badge.className = "badge-status status-" + skill.status;
    badge.textContent = "Būsena: " + STATUSES[skill.status];
    const xp = document.createElement("span");
    xp.className = "skill-xp";
    xp.textContent = "XP: " + skill.xp;
    meta.append(badge, xp);

    // Būsenos keitimo pasirinkimas
    const select = document.createElement("select");
    select.className = "skill-status-select";
    select.setAttribute("aria-label", "Keisti įgūdžio „" + skill.name + "“ būseną");
    Object.keys(STATUSES).forEach((key) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = STATUSES[key];
      option.selected = key === skill.status;
      select.appendChild(option);
    });
    select.addEventListener("change", () => changeStatus(skill.id, select.value));

    body.append(title, meta, select);
    card.append(icon, body);
    return card;
  }

  // Perpiešia visas korteles pagal kategorijas
  function renderCards() {
    Object.keys(containers).forEach((status) => {
      const box = containers[status];
      box.textContent = "";
      const list = skills.filter((s) => s.status === status);
      if (list.length === 0) {
        const empty = document.createElement("p");
        empty.className = "kanban-empty";
        empty.textContent = "Šioje kategorijoje įgūdžių nėra.";
        box.appendChild(empty);
        return;
      }
      list.forEach((s) => box.appendChild(createCard(s)));
    });
  }

  // Atnaujina XP, lygį, rangą ir progreso juostą
  function updateProgress() {
    const xp = calculateXP();
    const info = getLevelInfo(xp);
    const percent = calculateProgress(xp, info);

    document.getElementById("xpTotal").textContent = xp + " XP";
    document.getElementById("xpLevel").textContent = info.current.level;
    document.getElementById("xpRank").textContent = info.current.rank;

    const bar = document.getElementById("xpBarFill");
    bar.style.width = percent + "%";
    bar.textContent = percent + "%";
    bar.setAttribute("aria-valuenow", percent);
  }

  // Atnaujina statistiką: bendras skaičius, atlikti, procentas
  function updateStats() {
    const total = skills.length;
    const done = skills.filter((s) => s.status === "done").length;
    const percent = total ? Math.round((done / total) * 100) : 0;

    document.getElementById("statTotal").textContent = total;
    document.getElementById("statDone").textContent = done;
    document.getElementById("statPercent").textContent = percent + "%";
  }

  // Visko atnaujinimas vienu kvietimu (be puslapio perkrovimo)
  function refreshModule() {
    renderCards();
    updateProgress();
    updateStats();
  }

  // Įgūdžio būsenos keitimas
  function changeStatus(id, newStatus) {
    const skill = skills.find((s) => s.id === id);
    if (!skill || !Object.prototype.hasOwnProperty.call(STATUSES, newStatus)) return;
    skill.status = newStatus;
    saveState();
    refreshModule();
  }

  // Pradinis atvaizdavimas (po Local Storage atkūrimo)
  refreshModule();
})();