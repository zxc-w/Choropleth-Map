import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

const w = 900;
const h = 600;

const svg = d3
  .select("svg")
  .attr("viewBox", `0 0 ${w} ${h}`)
  .attr("preserveAspectRatio", "xMidYMid meet");
const tooltip = d3.select("#tooltip");

const eduUrl =
  "https://cdn.freecodecamp.org/testable-projects-fcc/data/choropleth_map/for_user_education.json";
const mapUrl =
  "https://cdn.freecodecamp.org/testable-projects-fcc/data/choropleth_map/counties.json";

Promise.all([d3.json(mapUrl), d3.json(eduUrl)]).then(([mapData, eduData]) => {
  const counties = topojson.feature(mapData, mapData.objects.counties).features;
  const eduLookup = {};
  eduData.forEach((d) => {
    eduLookup[d.fips] = d;
  });

  const eduVals = eduData.map((d) => d.bachelorsOrHigher);
  const minEdu = d3.min(eduVals);
  const maxEdu = d3.max(eduVals);

  const color = d3
    .scaleThreshold()
    .domain(d3.range(minEdu, maxEdu, (maxEdu - minEdu) / 8))
    .range(d3.schemeBlues[9]);

  const path = d3.geoPath();
  svg
    .append("g")
    .selectAll("path")
    .data(counties)
    .join("path")
    .attr("class", "county")
    .attr("d", path)
    .attr("data-fips", (d) => d.id)
    .attr("data-education", (d) =>
      eduLookup[d.id] ? eduLookup[d.id].bachelorsOrHigher : 0
    )
    .attr("fill", (d) =>
      eduLookup[d.id] ? color(eduLookup[d.id].bachelorsOrHigher) : "#ccc"
    )
    .on("mouseover", (event, d) => {
      const data = eduLookup[d.id];
      tooltip
        .style("opacity", 1)
        .html(
          `<strong>${data.area_name}, ${data.state}</strong><br/>${data.bachelorsOrHigher}%`
        )
        .attr("data-education", data.bachelorsOrHigher)
        .style("left", event.pageX + 10 + "px")
        .style("top", event.pageY - 28 + "px");
    })
    .on("mousemove", function (event) {
      tooltip
        .style("left", event.pageX + 10 + "px")
        .style("top", event.pageY - 28 + "px");
    })
    .on("mouseout", function () {
      tooltip.style("opacity", 0);
    });

  const statesMesh = topojson.mesh(
    mapData,
    mapData.objects.states,
    (a, b) => a !== b
  );

  svg
    .append("path")
    .datum(statesMesh)
    .attr("class", "states")
    .attr("d", path)
    .attr("fill", "none")
    .attr("stroke", "#000")
    .attr("stroke-width", 1)
    .attr("pointer-events", "none");

  const thresholds = color.domain();
  const colors = color.range();

  const intervals = thresholds.map((t, i) => [t, thresholds[i + 1]]);
  intervals.push([thresholds[thresholds.length - 1], maxEdu]);

  const legendWidth = 300;
  const legendHeight = 10;

  const x = d3
    .scaleLinear()
    .domain([d3.min(eduVals), d3.max(eduVals)])
    .range([0, legendWidth]);

  const legend = svg
    .append("g")
    .attr("id", "legend")
    .attr("transform", `translate(${w / 2 - legendWidth / 2},0)`);

  legend
    .selectAll("rect")
    .data(intervals)
    .join("rect")
    .attr("x", (d) => x(d[0]))
    .attr("y", 0)
    .attr("width", (d) => x(d[1]) - x(d[0]))
    .attr("height", legendHeight)
    .attr("fill", (d) => color(d[0]));

  const xAxis = d3
    .axisBottom(x)
    .tickValues(thresholds)
    .tickSize(13)
    .tickFormat((d) => Math.round(d) + "%");
  legend.call(xAxis).select(".domain").remove();
});
