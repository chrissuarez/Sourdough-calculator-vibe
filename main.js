const starterHydrationRatio = {
    regular: 1.0,
    stiff: 0.5,
    liquid: 5.0
};

const mixinDefinitions = {
    wholeWheat: { label: "Whole Wheat Flour", enzymaticFactor: 1.1, contributesWholegrain: true },
    rye: { label: "Rye Flour", enzymaticFactor: 1.15, contributesWholegrain: true },
    spelt: { label: "Spelt Flour", enzymaticFactor: 1.1, contributesWholegrain: true },
    freshlyMilled: { label: "Freshly Milled Flour", enzymaticFactor: 1.1, contributesWholegrain: true },
    custom: { label: "Custom Mix-in", enzymaticFactor: 1.0, contributesWholegrain: false }
};
const mixinOptionOrder = ["wholeWheat", "rye", "spelt", "freshlyMilled", "custom"];

const numberFormatter = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1
});

const percentFormatter = new Intl.NumberFormat(undefined, {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
});

const form = document.getElementById("calculator-form");
const mixinsList = document.getElementById("mixins-list");
const addMixinButton = document.getElementById("add-mixin");
const calculateButton = document.getElementById("calculate-btn");
const customInoculationInput = document.getElementById("custom-inoculation");

let mixinRowCounter = 0;

initializeMixins();
wireBaseListeners();
render();

function initializeMixins() {
    if (!mixinsList) return;
    if (mixinsList.children.length === 0) {
        addMixinRow({ type: "wholeWheat", percent: 10 });
    }
}

function wireBaseListeners() {
    if (!form) return;
    form.addEventListener("submit", (event) => event.preventDefault());

    form.querySelectorAll("input, select").forEach((element) => {
        if (element.dataset.listenerAttached === "true") return;

        if (element.name === "inoculationMode") {
            element.addEventListener("change", () => {
                toggleCustomInoculation(form.elements["inoculationMode"].value === "manual");
                render();
            });
        } else if (element === customInoculationInput) {
            element.addEventListener("input", render);
        } else if (!element.closest(".mixins__row")) {
            element.addEventListener("input", render);
            element.addEventListener("change", render);
        }

        element.dataset.listenerAttached = "true";
    });

    if (addMixinButton) {
        addMixinButton.addEventListener("click", () => {
            addMixinRow();
            render();
        });
    }

    if (calculateButton) {
        calculateButton.addEventListener("click", render);
    }

    toggleCustomInoculation(form.elements["inoculationMode"] && form.elements["inoculationMode"].value === "manual");
}

function addMixinRow(defaults = {}) {
    if (!mixinsList) return;

    const rowId = ++mixinRowCounter;
    const requestedType = defaults.type || "custom";
    const type = mixinOptionOrder.includes(requestedType) ? requestedType : "custom";
    const percent = defaults.percent != null ? defaults.percent : 0;
    const customName = defaults.customName || "";

    const typeId = `mix-type-${rowId}`;
    const percentId = `mix-percent-${rowId}`;
    const customId = `mix-custom-${rowId}`;

    const row = document.createElement("div");
    row.className = "mixins__row";
    row.dataset.rowId = String(rowId);
    row.innerHTML = `
        <div class="form__group">
            <label for="${typeId}">Flour Type</label>
            <select id="${typeId}" class="mixins__type">
                ${buildMixinOptions(type)}
            </select>
        </div>
        <div class="form__group">
            <label for="${percentId}">Percentage (%)</label>
            <input id="${percentId}" class="mixins__percent" type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${percent}">
        </div>
        <div class="form__group mixins__custom ${type === "custom" ? "" : "is-hidden"}">
            <label for="${customId}">Custom Name</label>
            <input id="${customId}" class="mixins__custom-input" type="text" placeholder="e.g. Rye Flour" value="${customName}">
        </div>
        <button type="button" class="mixins__remove" aria-label="Remove mix-in">Remove</button>
    `;

    mixinsList.appendChild(row);
    toggleCustomField(row, type === "custom");
    attachMixinRowListeners(row);
}

function buildMixinOptions(selectedType) {
    const options = mixinOptionOrder.map((value) => {
        const meta = mixinDefinitions[value];
        if (!meta) return "";
        const isSelected = value === selectedType ? " selected" : "";
        return `<option value="${value}"${isSelected}>${meta.label}</option>`;
    });
    return options.join("");
}

function attachMixinRowListeners(row) {
    const typeSelect = row.querySelector(".mixins__type");
    const percentInput = row.querySelector(".mixins__percent");
    const customInput = row.querySelector(".mixins__custom-input");
    const removeButton = row.querySelector(".mixins__remove");

    if (typeSelect) {
        typeSelect.addEventListener("change", () => {
            const isCustom = typeSelect.value === "custom";
            toggleCustomField(row, isCustom);
            render();
        });
    }

    if (percentInput) {
        percentInput.addEventListener("input", render);
        percentInput.addEventListener("change", render);
    }

    if (customInput) {
        customInput.addEventListener("input", render);
    }

    if (removeButton) {
        removeButton.addEventListener("click", () => {
            row.remove();
            render();
        });
    }
}

function toggleCustomField(row, isCustom) {
    const customGroup = row.querySelector(".mixins__custom");
    if (!customGroup) return;
    customGroup.classList.toggle("is-hidden", !isCustom);
}

function toggleCustomInoculation(enable) {
    if (!customInoculationInput) return;
    customInoculationInput.disabled = !enable;
    if (!enable) {
        customInoculationInput.setAttribute("aria-disabled", "true");
    } else {
        customInoculationInput.removeAttribute("aria-disabled");
    }
}

function render() {
    const { data, error } = readFormValues();
    const errorEl = document.getElementById("form-error");

    if (error) {
        errorEl.textContent = error;
        clearResults();
        return;
    }

    errorEl.textContent = "";

    const { rate: inoculationRate, mode: inoculationMode } = resolveInoculationRate(data);

    const starterWeight = data.totalFlour * inoculationRate;
    const hydrationRatio = starterHydrationRatio[data.starterType] ?? starterHydrationRatio.regular;
    const starterFlour = starterWeight / (1 + hydrationRatio);
    const starterWater = starterFlour * hydrationRatio;

    const totalWaterNeeded = data.totalFlour * data.hydrationPercent / 100;
    const waterToAdd = Math.max(totalWaterNeeded - starterWater, 0);
    const saltWeight = data.totalFlour * data.saltPercent / 100;
    const flourToAdd = Math.max(data.totalFlour - starterFlour, 0);
    const estimatedDoughWeight = flourToAdd + starterFlour + waterToAdd + starterWater + saltWeight;

    updateResults({
        inoculationRate,
        inoculationMode,
        starterWeight,
        starterFlour,
        starterWater,
        flourToAdd,
        waterToAdd,
        saltWeight,
        estimatedDoughWeight,
        mix: data.mix,
        hydrationPercent: data.hydrationPercent,
        totalFlour: data.totalFlour
    });

    updateGuidance(data, inoculationRate, inoculationMode);
}

function readFormValues() {
    const totalFlour = parsePositiveNumber("flour-weight");
    const hydrationPercent = parsePositiveNumber("hydration");
    const saltPercent = parsePositiveNumber("salt");
    const starterType = document.getElementById("starter-type").value;
    const fermentationHours = parsePositiveNumber("fermentation-hours");

    const temperatureValue = parseFloatSafe(document.getElementById("temperature").value);
    const temperatureUnit = document.getElementById("temperature-unit").value;
    const temperatureC = toCelsius(temperatureValue, temperatureUnit);

    const inoculationMode = (form.elements["inoculationMode"] && form.elements["inoculationMode"].value) || "auto";
    const manualInoculationPercent = parsePositiveNumber("custom-inoculation", true);

    if (!Number.isFinite(totalFlour) || totalFlour <= 0) {
        return { error: "Provide a total flour weight greater than zero." };
    }
    if (!Number.isFinite(hydrationPercent) || hydrationPercent <= 0) {
        return { error: "Provide a hydration percentage greater than zero." };
    }
    if (!Number.isFinite(saltPercent) || saltPercent <= 0) {
        return { error: "Provide a salt percentage greater than zero." };
    }
    if (!Number.isFinite(temperatureC)) {
        return { error: "Ambient temperature is required." };
    }
    if (!Number.isFinite(fermentationHours) || fermentationHours <= 0) {
        return { error: "Fermentation time must be greater than zero." };
    }
    if (inoculationMode === "manual") {
        if (!Number.isFinite(manualInoculationPercent) || manualInoculationPercent <= 0) {
            return { error: "Provide a manual inoculation percentage greater than zero." };
        }
    }

    const mixEntries = [];
    let mixTotal = 0;
    let wholegrainTotal = 0;

    if (mixinsList) {
        mixinsList.querySelectorAll(".mixins__row").forEach((row) => {
            const typeField = row.querySelector(".mixins__type");
            const percentField = row.querySelector(".mixins__percent");
            if (!typeField || !percentField) return;

            const rawPercent = parseFloatSafe(percentField.value);
            if (!Number.isFinite(rawPercent) || rawPercent <= 0) {
                return;
            }

            const percent = clampPercent(rawPercent);
            if (percent !== rawPercent) {
                percentField.value = percent;
            }

            const type = mixinOptionOrder.includes(typeField.value) ? typeField.value : "custom";
            const meta = mixinDefinitions[type] || mixinDefinitions.custom;
            const customInput = row.querySelector(".mixins__custom-input");
            const name = type === "custom"
                ? (customInput && customInput.value.trim() ? customInput.value.trim() : meta.label)
                : meta.label;

            mixEntries.push({
                name,
                percent,
                enzymaticFactor: meta.enzymaticFactor,
                contributesWholegrain: Boolean(meta.contributesWholegrain)
            });
            mixTotal += percent;
            if (meta.contributesWholegrain) {
                wholegrainTotal += percent;
            }
        });
    }

    if (mixTotal > 100) {
        return { error: "Mix-in flour percentages cannot exceed 100% of the total flour." };
    }

    const basePercent = Math.max(100 - mixTotal, 0);
    if (basePercent > 0) {
        mixEntries.unshift({
            name: "Bread Flour",
            percent: basePercent,
            enzymaticFactor: 1.0,
            contributesWholegrain: false
        });
    }

    const mix = {
        entries: mixEntries,
        wholeWheatFraction: wholegrainTotal / 100,
        totalPercent: mixTotal + basePercent
    };

    return {
        data: {
            totalFlour,
            hydrationPercent,
            saltPercent,
            starterType,
            fermentationHours,
            temperatureC,
            mix,
            inoculationMode,
            manualInoculationPercent
        }
    };
}

function parsePositiveNumber(id, allowBlank = false) {
    const value = document.getElementById(id).value;
    if (allowBlank && value.trim() === "") {
        return NaN;
    }
    return parseFloatSafe(value);
}

function parseFloatSafe(value) {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : NaN;
}

function clampPercent(value) {
    if (!Number.isFinite(value) || value < 0) {
        return 0;
    }
    return Math.min(value, 100);
}

function toCelsius(value, unit) {
    if (!Number.isFinite(value)) return NaN;
    if (unit === "fahrenheit") {
        return (value - 32) * (5 / 9);
    }
    return value;
}

function calculateInoculationRate(temperatureC, fermentationHours, wholeWheatFraction, hydrationFraction) {
    const temp = clamp(temperatureC, 10, 35);
    const hours = clamp(fermentationHours, 4, 24);
    const hydration = clamp(hydrationFraction, 0.55, 1.1);
    const ww = clamp(wholeWheatFraction, 0, 1);

    const baseRate = 0.1 * (10 / hours);
    const temperatureEffect = Math.pow(0.93, temp - 24);
    const wheatEffect = clamp(1 - 0.25 * ww, 0.65, 1.1);
    const hydrationEffect = clamp(1 - 0.4 * (hydration - 0.7), 0.6, 1.2);

    let rate = baseRate * temperatureEffect * wheatEffect * hydrationEffect;
    rate = clamp(rate, 0.01, 0.2);
    return rate;
}

function resolveInoculationRate(data) {
    if (data.inoculationMode === "manual") {
        const limitedPercent = clamp(data.manualInoculationPercent, 0.5, 40);
        return {
            rate: limitedPercent / 100,
            mode: "manual"
        };
    }

    return {
        rate: calculateInoculationRate(
            data.temperatureC,
            data.fermentationHours,
            data.mix.wholeWheatFraction,
            data.hydrationPercent / 100
        ),
        mode: "auto"
    };
}

function updateResults(result) {
    const modeLabel = result.inoculationMode === "manual" ? "manual" : "recommended";
    setText("inoculation", `${percentFormatter.format(result.inoculationRate)} (${modeLabel} / ${numberFormatter.format(result.inoculationRate * 1000)} g per kg of flour)`);
    setText("starter-weight", formatGrams(result.starterWeight));
    setText("starter-contribution", `${formatGrams(result.starterFlour)} flour / ${formatGrams(result.starterWater)} water`);
    setText("additional-flour", formatGrams(result.flourToAdd));
    setText("additional-water", formatGrams(result.waterToAdd));
    setText("salt-weight", formatGrams(result.saltWeight));
    setText("dough-weight", formatGrams(result.estimatedDoughWeight));

    const flourTableBody = document.getElementById("flour-table-body");
    flourTableBody.innerHTML = "";
    result.mix.entries.forEach((entry) => {
        const row = document.createElement("tr");
        const weight = (entry.percent / 100) * result.totalFlour;
        row.innerHTML = `
            <td>${entry.name}</td>
            <td>${numberFormatter.format(entry.percent)}%</td>
            <td>${formatGrams(weight)}</td>
        `;
        flourTableBody.appendChild(row);
    });

    const flourSummary = document.getElementById("flour-summary");
    flourSummary.textContent = `Total flour accounted for: ${numberFormatter.format(result.mix.entries.reduce((sum, entry) => sum + entry.percent, 0))}%`;
}

function updateGuidance(data, inoculationRate, inoculationMode) {
    const aliquotTarget = calculateAliquotTarget(data.mix.entries, data.hydrationPercent);
    const inoculationDescriptor = inoculationMode === "manual" ? "manual" : "recommended";
    const aliquotText = `Aim for the aliquot jar to rise by about ${aliquotTarget.low}% - ${aliquotTarget.high}% before moving to pre-shape. With the current blend this aligns with an estimated ${formatDuration(data.fermentationHours)} bulk at ${numberFormatter.format(data.temperatureC)} \u00B0C using a ${inoculationDescriptor} inoculation rate of ${percentFormatter.format(inoculationRate)}.`;
    setText("aliquot-guidance", aliquotText);
}

function calculateAliquotTarget(entries, hydrationPercent) {
    const hydrationFactor = clamp(hydrationPercent, 55, 100);
    let enzymaticScore = entries.reduce((score, entry) => {
        return score + ((entry.enzymaticFactor || 1) - 1) * (entry.percent / 100);
    }, 0);

    const baseRise = 75;
    const hydrationAdjustment = -0.2 * (hydrationFactor - 70);
    const enzymaticAdjustment = -25 * enzymaticScore;

    const target = clamp(baseRise + hydrationAdjustment + enzymaticAdjustment, 55, 90);
    return {
        low: Math.round(target),
        high: Math.round(Math.min(target + 10, 95))
    };
}

function clearResults() {
    setText("inoculation", "—");
    setText("starter-weight", "—");
    setText("starter-contribution", "—");
    setText("additional-flour", "—");
    setText("additional-water", "—");
    setText("salt-weight", "—");
    setText("dough-weight", "—");
    document.getElementById("flour-table-body").innerHTML = "";
    setText("flour-summary", "");
    setText("aliquot-guidance", "");
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function formatGrams(value) {
    if (!Number.isFinite(value)) {
        return "—";
    }
    return `${numberFormatter.format(value)} g`;
}

function setText(id, text) {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = text;
    }
}

function formatDuration(hours) {
    if (!Number.isFinite(hours)) return "—";
    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);
    if (minutes === 0) {
        return `${wholeHours} hour${wholeHours === 1 ? "" : "s"}`;
    }
    return `${wholeHours}h ${minutes.toString().padStart(2, "0")}m`;
}
