Software Developer Brief: Sourdough Framework Calculator  
**Project Goal:** To develop a highly scalable and predictive recipe calculator for sourdough bread, utilizing the principles of Baker's Math and the concept of controlled fermentation time (Fermentolysis) as outlined in *The Sourdough Framework*.  
1\. Core Mathematical Principle: Baker's Math  
The calculator must be built entirely around the concept of **Baker's Math**.  
1\. **Baseline:** The total weight of **Flour** in the recipe must always be treated as the **100% baseline**.  
2\. **Scaling:** All other ingredients (Water, Sourdough Starter, Salt, etc.) are calculated as a percentage relative to the total flour weight.  
3\. **Calculation Logic:** The weight of any ingredient is calculated by multiplying the total flour weight by the ingredient's percentage (expressed as a decimal).  
    ◦ *Example:* If total flour is 1400 g and water is 60%, water weight \= 1400 g × 0.6 \= 840 g.  
2\. Required Inputs  
The user must be able to input the following parameters:

| Input Parameter | Data Type | Source/Default Logic |
| :---- | :---- | :---- |
| **Target Total Flour Weight** | Grams (g) | This serves as the 100% baseline for all other calculations. |
| **Target Dough Hydration** | Percentage (%) | The total water content relative to total flour. Recommend a starting range of 60% to 90%. |
| **Salt Percentage** | Percentage (%) | Default typically set at 2%. |
| **Starter Type Used** | Selection | Must account for: **Regular** (100% hydration), **Stiff** (50% to 60% hydration), or **Liquid** (\~500% hydration). |
| **Ambient Temperature** | Celsius (°C) or Fahrenheit (°F) | Used to determine the appropriate **Inoculation Rate** for timing control (see Section 3). |
| **Target Bulk Fermentation Time** | Hours | Target window should typically be 8 to 12 hours (the "sweet spot" for fermentolysis). |

3\. Key Calculation: Controlling Fermentation Time (Inoculation Rate)  
The developer must integrate logic that determines the appropriate **Inoculation Rate** (the percentage of starter to use, typically 1% to 20% of flour weight) based on the user's desired fermentation time and ambient temperature. This leverages the **Fermentolysis** approach.  
**Logic Rules:**  
1\. **Inverse Relationship:** The calculator must understand that the more starter used, the faster the bulk fermentation process will be. Conversely, using less starter (e.g., 5% to 10%) promotes a slower, longer, more flavourful bulk fermentation (Fermentolysis).  
2\. **Temperature Adjustment:** Fermentation speed is highly dependent on ambient temperature. To maintain the target 8–12 hour bulk fermentation window:  
    ◦ **Warm Environments:** In higher temperatures (e.g., 25°C/77°F and above), the calculation must reduce the recommended starter percentage (Inoculation Rate) significantly (e.g., 1% to 5%) to slow down the process and avoid over-fermentation.  
    ◦ **Cooler Environments:** In lower temperatures (e.g., 20°C/68°F), the calculation should suggest a higher starter percentage (e.g., 10% to 20%) to accelerate the fermentation process.  
    ◦ *Developer Note:* A function mapping temperature input to a suitable suggested inoculation rate output is critical here (e.g., referencing Table 7.1 and related text).  
4\. Output Calculations (Final Recipe)  
The calculator must output the final required weight for each ingredient in grams, ensuring the **Target Dough Hydration** is met, especially considering the water and flour contributed by the starter.  
1\. **Calculate Component Weights (Baker's Math):** Calculate the initial weight requirement for Salt and Starter based on their respective percentages of total flour.  
2\. **Calculate Starter Contribution:** Determine how much flour and water are contributed by the required weight of the Sourdough Starter based on its hydration type (Regular, Stiff, Liquid).  
    ◦ *Example for 100g of 100% hydration starter:* 50g flour, 50g water.  
    ◦ *Example for 100g of 50% hydration stiff starter:* \~66.7g flour, 33.3g water.  
3\. **Calculate Remaining Water Needed:** The **Total Water** required (based on Target Dough Hydration percentage of total flour) must be reduced by the **Water Contribution from the Starter**.

| Output Parameter | Calculation Logic |
| :---- | :---- |
| **Total Flour (100%)** | User Input (Baseline) |
| **Starter Weight** | Total Flour Weight × Inoculation Rate (determined in Section 3\) |
| **Salt Weight** | Total Flour Weight × Salt Percentage |
| **Final Water Weight** | (Total Flour Weight × Target Dough Hydration Percentage) \- (Water contributed by Starter) |

5\. Advanced Features / Suggested Enhancements  
• **Flour Mix-in Support:** Allow users to specify a percentage of mix-in flours (e.g., 10% Whole Wheat Flour, 90% Bread Flour). Note that **Whole Wheat Flour** increases enzymatic activity and thus slightly speeds up fermentation.  
• **Aliquot Monitoring Guidance:** Integrate instructions for monitoring the bulk fermentation visually using an **Aliquot Jar**. The calculator should recommend a target volume increase percentage based on the dough's estimated protein content (if available), referencing Table 7.3.  
• **Hydration Test Guidance:** Provide output warning/advice on starting hydration, suggesting a simple test using multiple flour/water ratios to find the "no-go zone" of the flour.  
6\. Source Code Reference  
The full source code for *The Sourdough Framework* is available at `https://github.com/hendricius/the-sourdough-framework/` under CC-BY-SA license. Developers should consult the book content and flowcharts (e.g., Flowchart 7.2 for starter readiness, Flowchart 7.4 for bulk fermentation check, and Flowchart 7.7 for proofing) to ensure logical steps are reflected in the user interface or guidance notes.  
