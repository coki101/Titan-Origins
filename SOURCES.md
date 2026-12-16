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

## NASA Exoplanet Archive · 2026-12-16

[TAP](https://exoplanetarchive.ipac.caltech.edu/TAP/sync) • SELECT * FROM pscomppars WHERE hostname IN ('GJ 1214','K2-18'). Composite values, signed err1/err2, — unavailable. Period from orbital fit, equilibrium temperature modelled, stellar and planetary parameters inferred. Spin, water, textures and atmosphere are illustrative.

### K2-18 b · mass provenance Mass

- pl_orbper (d) 32.939623 [0.000095, -0.0001] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)
- pl_orbsmax (AU) 0.1429 [0.006, -0.0065] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)
- pl_rade (Earth radii) 2.37 [0.22, -0.22] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)
- pl_bmasse (Earth masses) 8.92 [1.7, -1.6] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)
- pl_eqt (K) 284 [15, -15] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)
- st_mass (solar masses) 0.359 [0.047, -0.047] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)
- st_rad (solar radii) 0.411 [0.038, -0.038] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)
- st_teff (K) 3457 [39, -39] [Sarkis et al. 2018](https://ui.adsabs.harvard.edu/abs/2018AJ....155..257S/abstract)

### GJ 1214 b · mass provenance Mass

- pl_orbper (d) 1.580404531 [1.8e-8, -1.7e-8] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)
- pl_orbsmax (AU) 0.01505 [0.00011, -0.00011] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)
- pl_rade (Earth radii) 2.733 [0.033, -0.031] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)
- pl_bmasse (Earth masses) 8.41 [0.36, -0.35] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)
- pl_eqt (K) 567 [7.6, -7.6] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)
- st_mass (solar masses) 0.182 [0.0042, -0.0041] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)
- st_rad (solar radii) 0.2162 [0.0025, -0.0024] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)
- st_teff (K) 3101 [43, -43] [Mahajan et al. 2024](https://ui.adsabs.harvard.edu/abs/2024ApJ...963L..37M/abstract)

### K2-18 c · mass provenance Msini

- pl_orbper (d) 8.962 [0.008, -0.008] [Cloutier et al. 2017](https://ui.adsabs.harvard.edu/abs/2017A&A...608A..35C/abstract)
- pl_orbsmax (AU) 0.06 [0.003, -0.003] [Cloutier et al. 2017](https://ui.adsabs.harvard.edu/abs/2017A&A...608A..35C/abstract)
- pl_rade (Earth radii) 2.65 [—, —] [Calculated Value](https://exoplanetarchive.ipac.caltech.edu/docs/pscp_calc.html)
- pl_bmasse (Earth masses) 7.51 [1.33, -1.33] [Cloutier et al. 2017](https://ui.adsabs.harvard.edu/abs/2017A&A...608A..35C/abstract)
- pl_eqt (K) 363 [14, -14] [Cloutier et al. 2017](https://ui.adsabs.harvard.edu/abs/2017A&A...608A..35C/abstract)
- st_mass (solar masses) 0.359 [0.047, -0.047] [Cloutier et al. 2017](https://ui.adsabs.harvard.edu/abs/2017A&A...608A..35C/abstract)
- st_rad (solar radii) 0.411 [0.038, -0.038] [Cloutier et al. 2017](https://ui.adsabs.harvard.edu/abs/2017A&A...608A..35C/abstract)
- st_teff (K) 3457 [39, -39] [Cloutier et al. 2017](https://ui.adsabs.harvard.edu/abs/2017A&A...608A..35C/abstract)
