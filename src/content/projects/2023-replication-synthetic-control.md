---
title: "Causal Inference of Political Intervention"
description: Replicated and extended a synthetic control analysis of Philadelphia SNAP benefit redemption.
toDate: 2023-12
code: https://github.com/mychiffonn/synthetic-control-rep
url: https://rpubs.com/chiffonng/cs130-final
doc: https://github.com/mychiffonn/synthetic-control-rep/blob/main/CS130%20Final%20Assignment.pdf
selected: true
types:
  - research
  - coursework
skills:
  - R
  - Causal inference
  - Synthetic control
---

For the final project of Minerva's *Statistical Modeling: Prediction and Causal Inference* (CS130, taught by Prof. Alexis Diamond, a co-author of the `Synth` package), Aida Mazyte and I replicated and extended Chrisinger (2021), "[Philadelphia's Excise Tax on Sugar-Sweetened and Artificially Sweetened Beverages and Supplemental Nutrition Assistance Program Benefit Redemption](https://ajph.aphapublications.org/doi/full/10.2105/AJPH.2021.306464)". The write-up is in the [PDF](https://github.com/mychiffonn/synthetic-control-rep/blob/main/CS130%20Final%20Assignment.pdf), the rendered notebook is on [RPubs](https://rpubs.com/chiffonng/cs130-final), and the paper's own [code and data](https://ora.ox.ac.uk/objects/uuid:74e97397-1f7b-4b44-b22c-899d74fa0b83) are on Oxford's research archive.

## The study

In January 2017, Philadelphia County taxed sugar-sweetened and artificially sweetened beverages. Chrisinger asks how this changed shopping by low-income households, using the monthly dollars redeemed through SNAP (the Supplemental Nutrition Assistance Program) as a proxy for where they shop. Two causal claims stood out to us:

1. The tax reduced SNAP redemption in Philadelphia, meaning less consumption of taxed drinks among low-income consumers.
2. SNAP redemption rose in the neighboring counties (Bucks, Delaware, Montgomery), possibly because Philadelphians traveled there to shop.

Each county is a single treated unit, so the paper uses the synthetic control method. For each county, a weighted combination of untreated counties (the donor pool) is built to match its pre-2017 trajectory, and the post-2017 gap between the real county and its synthetic twin is read as the effect.

## Replication

We rebuilt the pipeline in R with `Synth`. The authors only released the final dataset, not the smaller raw datasets behind it, so a large part of the work was cleaning and reorganizing the data ourselves: aligning half-yearly observations from January 2005 to July 2019, building a time index, and keeping only counties with complete data.

**Donor pool.** The paper selects counties that resemble the treated county, so we repackaged that logic as a function. It computes median predictors, fits a log-linear trend of redemption over time for two pre-tax periods (before 2012 and 2012 to 2015), and keeps counties whose slopes and predictors fall within set ranges of the treated county's.

```r
get_similar_counties <- function(
    d, treatment.county, span1 = 1.25, span2 = 1.25, span3 = 5) {
  # remove the other study counties, then compare slopes and predictors
  # of every candidate county against the treated county
}
```

**Predictors.** We matched on unemployment rate, log authorized SNAP stores, log SNAP individuals and log SNAP benefits (USDA), plus the outcome itself at every other half-year before the tax. We had to drop log population: it was almost perfectly correlated with both log redemption and log authorized stores. That deviates from the paper's specification.

```r
dataprep.out <- dataprep(
  foo = d,
  predictors = c("Unemployment.Rate", "log.Authorized.Stores",
                 "log.Snap.Individuals.USDA", "log.Snap.Benefits.USDA"),
  dependent = "log.Redemption.Amt",
  special.predictors = list(
    list("log.Redemption.Amt", 2, "mean"),
    list("log.Redemption.Amt", 4, "mean"),
    # ... every other half-year up to 24
  ),
  unit.variable = "id", time.variable = "time",
  treatment.identifier = j, controls.identifier = controlunits,
  time.predictors.prior = 1:pretreat.last.halfyear,
  time.optimize.ssr = 1:pretreat.last.halfyear,
  time.plot = 1:posttreat.last.halfyear
)
synth.out <- synth(dataprep.out, quadopt = "ipop")
```

### Results

![Left: gap plots from the original study (Figure 2). Right: our replication. Top row is total SNAP redemption in millions of dollars, bottom row is redemption per participant in dollars. The dashed line marks January 2017.](2023-synthetic-control-replication.png)

The shapes of our curves are similar to the original, especially for redemption per participant, but the magnitudes are not.

- **Total redemption (top row).** Philadelphia has no good synthetic control in the paper, and ours is no better: its gap sits well above zero long before the tax. The neighbors show the same upward trend after 2017 as in the original, but the effect is smaller and the pre-tax period is less variable.
- **Per participant (bottom row).** Montgomery County in particular lacks a good synthetic fit in our version. Philadelphia's post-tax dip, which the original reports as a decrease, is hard to tell apart from pre-tax fluctuations of similar size.

We attribute the gaps to two things: we only had the final dataset and could not reproduce the authors' cleaning steps, and we had to drop predictors because of multicollinearity. It is also possible that the original effect was overstated. We asked the author to share the remaining datasets so the results can be tested.

## Extension: leave-one-out robustness

The paper says it ran a leave-one-out analysis, but we could not find it in the published materials. A synthetic control is only credible if no single donor drives it, so we ran it ourselves. For each treated county we refit the synthetic control once per donor, each time dropping one county from the pool, and plotted every resulting gap against the original one. The refits are independent, so we ran them in parallel with `foreach`.

```r
loo.gaps <- foreach(control_unit = controlunits, .combine = rbind,
                    .packages = "Synth") %dopar% {
  dataprep.out <- dataprep(
    foo = d[d$id != control_unit, ],  # drop one donor
    controls.identifier = setdiff(controlunits, control_unit),
    # same predictors and settings as the main model
  )
  synth.out <- synth(dataprep.out, quadopt = "ipop")
  gap <- as.numeric(
    dataprep.out$Y1plot - (dataprep.out$Y0plot %*% synth.out$solution.w)
  )
  data.frame(half.year = timekey$Date, county = as.character(control_unit), gap = gap)
}
```

![Leave-one-out check for Philadelphia, redemption per participant. Black is the main synthetic control, gray lines are the leave-one-out refits.](2023-synthetic-control-loo-phil.png)

Philadelphia's donor pool is tiny, since few U.S. counties look like it. Only a few refits are produced, and they disagree with each other even before the tax. The model for Philadelphia is not robust.

![Leave-one-out check for Delaware County, redemption per participant.](2023-synthetic-control-loo-dela.png)

Delaware County looks very different. Many refits are produced, and nearly all of them track the original closely before 2017. The spread afterward could come from model sensitivity, or from other external factors that moved similar counties without the tax. Its model is relatively robust, which fits Delaware being the county where our replication and the original agreed best.

## Takeaways

- Qualitatively similar trends reproduced, but the effect sizes did not, and the Philadelphia model failed the robustness check.
- We held back from drawing conclusions about the tax's effect on low-income shoppers in Philadelphia or its neighbors until the discrepancies in data and implementation are resolved.
- Synthetic control results depend heavily on the size and quality of the donor pool, which a leave-one-out check exposes directly. Publishing intermediate datasets matters for replication.

**Contributions.** I cleaned the data, wrote the code for the replication and the leave-one-out analysis, and helped interpret and review the write-up. Aida reviewed and debugged the code, contributed to the leave-one-out analysis, and wrote the report. We used ChatGPT to help build the plots with more complex packages and to debug.
