# Interactive Cosmos Engine

## Sources and licenses

The images in public/maps are adaptations of [Solar System Scope textures](https://www.solarsystemscope.com/textures/) by Solar System Scope under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The license remains applicable to the adapted images. Source maps include reconstructed imagery and enhanced colors. We resized and converted them to WebP. Earth uses day, night, cloud, normal and specular layers. A specular mask controls highlights. Other surfaces use calculated shading. These maps do not constitute measured topography.

The engine starts with 1024 px color maps. Venus, Jupiter, Saturn, Earth, Mercury, Mars and the Moon can load 4096 px on focus. On close approach Earth, Mercury, Mars and the Moon can reach 8192 px on wide screens reporting 8 GB or more of device memory and adequate WebGL texture limits. WebP limits transfer size. Decoded GPU memory requirements are higher. The previous high-resolution textures are disposed when the focus changes.

[Planetary constants](https://ssd.jpl.nasa.gov/planets/phys_par.html), [satellite properties](https://ssd.jpl.nasa.gov/sats/phys_par/) and [mean elements](https://ssd.jpl.nasa.gov/sats/elem/) from NASA/JPL inform the rounded Solar System model. It includes eight planets and five moons. The Saturn view uses the same Sun and Saturn plus seven moons, two shared with the solar view.

The four extrasolar catalogs in public/archive.mjs use a snapshot of [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html), operated by Caltech under contract with NASA under the Exoplanet Exploration Program. Composite parameters include estimates. Query for reproduction follows.

```sql
select pl_name, hostname, pl_orbper, pl_orbsmax, pl_rade, pl_bmasse, pl_eqt,
       st_mass, st_rad, st_teff
from pscomppars
where hostname in ('TRAPPIST-1','Kepler-186','Proxima Cen','LHS 1140')
```

The snapshot contains 7, 5, 2 and 2 planets respectively. Orbital periods use archive days, distances use AU, masses and radii use Earth units for planets and solar units for stars. Equilibrium temperature in K does not specify surface conditions. Rotation is assumed synchronous for these exoplanets. Their landscapes, atmospheres, geological types and water distributions are illustrative. No evidence of biology is inferred. See README for the Titan research and orbital model.

## Simulation boundaries

Spin, orbital motion and parent-relative satellite positions use one simulation clock. The initial phases are composed for the camera. Overview fill lighting, compressed distances, enlarged bodies, star activity, dust, meteor streaks, comet, rotating spiral fields and the locations of galaxies are visual aids. The distant galaxies are scenery. The system selector switches local scenes without tracking interstellar trajectories. Close views sample a spherical surface with local relief where applicable. There is no walking character or measured landing site.

The simulator calculates (F × (1 − A) / (4σ))^0.25 + ΔT in K using incident flux F, albedo A and an adjustable greenhouse offset ΔT under uniform energy redistribution. For a moon it uses the host planet's orbital distance. Planetary systems built from seeds encode stellar mass, orbital scale and moon count in addition to the design values documented in README. The generated system uses the selected mass for orbital periods. Display radii and distances remain schematic. Local visits and bookmarks use browser storage. Authenticated saved worlds are separate.

## Catalog additions · 2026-12-16

The snapshot in public/archive.mjs adds four TOI-700 planets and GJ 1214 b from the [NASA Exoplanet Archive PSCompPars table](https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select%20*%20from%20pscomppars%20where%20hostname%20in%20(%27TOI-700%27,%27GJ%201214%27)&format=json). Filter by hostname, then order by pl_orbper. Composite values can come from different publications.

- pl_orbper is the fitted period in days. pl_orbsmax is the inferred semimajor axis in AU. pl_rade is the inferred radius in Earth radii. pl_bmasse is in Earth masses. pl_bmassprov distinguishes the mass-radius estimates for TOI-700 from the archive mass for GJ 1214 b.
- st_mass and st_rad use solar units. st_teff is effective stellar temperature in K. pl_eqt is modeled equilibrium temperature in K. The err1 and err2 fields give the upper and lower signed uncertainties in the corresponding units. Null means unavailable. The snapshot contains no confirmed atmospheric composition or measured surface temperature for these planets.
- Circular motion, initial phases, spin, relative display scale, terrain, water and visual atmospheric effects are illustrative. The lab uses a uniform global energy balance, σ = 5.670374419e-8 W m⁻² K⁻⁴ and a user-defined offset. The initial 30% reflectivity and 33 K offset are simulator defaults. The 1361 W/m² CSV example is a controlled input even when the selected world is Titan.
