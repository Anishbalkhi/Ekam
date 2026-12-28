import * as THREE from "three";

/*
  How surfaces look.

  The light in the house was worked out beforehand in Blender (model/bake.py) and
  is stored as pictures, one patch per surface. Here a surface's colour is
  multiplied by its stored light, and only what changes with the viewpoint is
  worked out live: reflections, taken from pictures of the surroundings.

  Light is stored on a scale of doublings, so dark corners keep as many steps as
  bright lamps do: light = 2 ^ (value * (HI - LO) + LO). Keep in step with model/pack.py.
*/
const LO = -7;
const HI = 4;
export const DECODE = `exp2( v * ${(HI - LO).toFixed(1)} + ${LO.toFixed(1)} )`;

/** How much brighter everything outdoors is shown than it was worked out to be, as a camera set for dusk would. */
export const DUSK = 1.75;

/* what the garden's light picture covers, in metres: x, then z. Keep in step with model/bake.py */
const GX = [-32, 28];
const GZ = [-18, 44];

/* the film-like curve Blender's previews use, with a little more contrast than three.js's own version */
const CURVE = /* glsl */ `
vec3 CustomToneMapping( vec3 color ) {
	const mat3 inset = mat3( 0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859 );
	const mat3 outset = mat3( 1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405 );
	color = inset * ( LINEAR_SRGB_TO_LINEAR_REC2020 * ( color * toneMappingExposure ) );
	color = clamp( ( log2( max( color, 1e-10 ) ) + 12.47393 ) / 16.5, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = pow( max( color, 0.0 ), vec3( 1.22 ) );
	color = mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), color, 1.07 );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * pow( max( outset * color, 0.0 ), vec3( 2.2 ) );
	return clamp( color, 0.0, 1.0 );
}`;

export function setFilmCurve(renderer: THREE.WebGLRenderer) {
  const chunk = THREE.ShaderChunk as unknown as Record<string, string>;
  chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", CURVE);
  renderer.toneMapping = THREE.CustomToneMapping;
}

/** A picture of the surroundings, seen from one point. Inside a room the reflections are fitted to its walls. */
export type Probe = {
  at: THREE.Vector3;
  box: THREE.Box3 | null;
  soft: THREE.Texture | null; // blurred copies, for rough surfaces
  sharp: THREE.CubeTexture | null; // for glass
};

/** Adds the stored light and the fitted reflections to one of three.js's own materials. */
export function lit(mat: THREE.MeshStandardMaterial, probe: Probe, gain = 1) {
  const far = new THREE.Vector3(1e5, 1e5, 1e5);
  const uniforms = {
    probeAt: { value: probe.at },
    boxLow: { value: probe.box ? probe.box.min : far.clone().negate() },
    boxHigh: { value: probe.box ? probe.box.max : far },
    fitted: { value: probe.box ? 1 : 0 },
    gain: { value: gain },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 probeAt, boxLow, boxHigh;\nuniform float fitted, gain;")
      .replace(
        "#include <lights_fragment_maps>",
        /* glsl */ `
	float lamp = 1.0;
	#ifdef USE_LIGHTMAP
	{
		vec3 v = texture2D( lightMap, vLightMapUv ).rgb;
		vec3 stored = ${DECODE} * gain;
		#ifdef USE_NORMALMAP
			/* the stored light knows nothing of the grain; rake it a little so the grain shows */
			vec3 rake = normalize( ( viewMatrix * vec4( 0.45, 0.5, 0.6, 0.0 ) ).xyz );
			stored *= clamp( 1.0 + 0.8 * dot( normal - nonPerturbedNormal, rake ), 0.55, 1.5 );
		#endif
		irradiance += stored * PI;
		lamp = clamp( dot( stored, vec3( 0.333 ) ) * 6.0 + 0.12, 0.0, 1.0 );
	}
	#endif
	#ifdef ENVMAP_TYPE_CUBE_UV
	{
		vec3 mirrored = reflect( - geometryViewDir, geometryNormal );
		mirrored = normalize( mix( mirrored, geometryNormal, material.roughness * material.roughness ) );
		mirrored = inverseTransformDirection( mirrored, viewMatrix );
		vec3 here = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
		vec3 reach = max( ( boxHigh - here ) / mirrored, ( boxLow - here ) / mirrored );
		vec3 hit = here + mirrored * min( min( reach.x, reach.y ), reach.z ) - probeAt;
		mirrored = mix( mirrored, normalize( hit ), fitted );
		radiance += textureCubeUV( envMap, mirrored, material.roughness ).rgb * envMapIntensity * lamp;
	}
	#endif`,
      );
  };
  mat.customProgramCacheKey = () => "lit";
  return mat;
}

/* looks up the light that falls on the garden at a place, in metres */
const GARDEN = /* glsl */ `
uniform sampler2D gardenLight;
vec3 gardenAt( vec2 p ) {
	vec3 v = texture2D( gardenLight, ( p - vec2( ${GX[0].toFixed(1)}, ${GZ[0].toFixed(1)} ) ) / vec2( ${(GX[1] - GX[0]).toFixed(1)}, ${(GZ[1] - GZ[0]).toFixed(1)} ) ).rgb;
	return ${DECODE} * ${DUSK.toFixed(2)};
}`;

const LAMPS = "1.0"; // how much further the lamps' pools of light are brought up (1.5 at the old dusk; morning: as baked)
const LAST_LIGHT = "vec3( -0.635, 0.559, 0.533 )"; // the way to the morning sun (model/sky.py GLOW -130, SUN_UP 34)

export type LandKind = "ground" | "slab" | "grass" | "leaf" | "bark";

/** Materials for everything outdoors: lit by the garden's light picture and the open sky. */
export function outdoors(mat: THREE.MeshLambertMaterial, kind: LandKind, light: THREE.Texture) {
  const plant = kind === "grass" || kind === "leaf";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.gardenLight = { value: light };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vPlace; varying vec3 vRoot; varying float vShade;
${kind === "grass" ? "attribute vec2 cell;" : ""}${kind === "leaf" ? "attribute vec2 uv1;" : ""}`,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `#include <project_vertex>
	vec4 place = vec4( transformed, 1.0 );
	vRoot = vec3( 0.0 );
	#ifdef USE_INSTANCING
		place = instanceMatrix * place;
		vRoot = instanceMatrix[ 3 ].xyz;
	#endif
	vPlace = ( modelMatrix * place ).xyz;
	vShade = ${kind === "leaf" ? "uv1.x" : kind === "grass" ? "position.y" : "1.0"};
	${kind === "grass" ? "vMapUv = uv * 0.5 + cell;" : ""}`,
      );
    let f = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPlace; varying vec3 vRoot; varying float vShade;\n${GARDEN}`)
      .replace(
        "#include <lights_fragment_maps>",
        /* glsl */ `
	{
		vec3 up = inverseTransformDirection( normalize( vNormal ), viewMatrix );
		vec3 open = gardenAt( vec2( -30.0, 40.0 ) ); // under the open sky, away from every lamp
		${
          kind === "ground" || kind === "slab"
            ? `vec3 here = gardenAt( vPlace.xz );
		irradiance += PI * ( here + max( vec3( 0.0 ), here - open ) * ${LAMPS} );`
            : kind === "grass"
              ? `vec3 here = gardenAt( vRoot.xz + vec2( 0.0, vRoot.y > 0.33 ? 1.3 : 0.0 ) ); // the raised beds stand over the dark patch under the deck
		here += max( vec3( 0.0 ), here - open ) * ${LAMPS};
		irradiance += PI * here * mix( 0.30, 1.25, smoothstep( 0.0, 0.8, vShade ) );
		/* light from the sky shining through the blades */
		irradiance += PI * vec3( 0.20, 0.19, 0.14 ) * pow( max( 0.0, dot( normalize( vPlace - cameraPosition ), ${LAST_LIGHT} ) ), 3.0 ) * smoothstep( 0.2, 1.0, vShade );`
              : `vec3 near = gardenAt( vPlace.xz );
		vec3 lampLight = max( vec3( 0.0 ), near - open ) * exp( - vPlace.y * 0.5 );
		irradiance += PI * vShade * ( mix( vec3( 0.045, 0.045, 0.03 ), open, 0.5 + 0.5 * up.y ) + lampLight );
		irradiance += PI * vShade * vec3( 0.42, 0.40, 0.32 ) * ( 0.25 + 0.75 * max( 0.0, dot( up, ${LAST_LIGHT} ) ) ) * 0.6;`
        }
	}`,
      );
    if (plant) {
      /* far off, thin leaves would fade away with the smaller copies of the picture: keep their cover */
      f = f.replace(
        "#include <alphatest_fragment>",
        /* glsl */ `
	{
		vec2 across = dFdx( vMapUv * 1024.0 ), down = dFdy( vMapUv * 1024.0 );
		diffuseColor.a *= 1.0 + max( 0.0, 0.5 * log2( max( dot( across, across ), dot( down, down ) ) ) ) * 0.28;
	}
	#include <alphatest_fragment>`,
      );
    }
    if (kind === "ground") {
      f = f.replace(
        "#include <map_fragment>",
        /* glsl */ `
	{
		vec2 p = vPlace.xz;
		vec3 a = texture2D( map, p / 3.1 ).rgb;
		vec3 b = texture2D( map, vec2( p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8 ) / 11.0 ).rgb;
		vec3 c = texture2D( map, vec2( p.x * 0.6 + p.y * 0.8, p.y * 0.6 - p.x * 0.8 ) / 47.0 ).rgb;
		diffuseColor.rgb *= sqrt( a * b ) * ( 0.45 + c * vec3( 9.8, 10.4, 34.0 ) );
	}`,
      );
    }
    shader.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => "land-" + kind;
  return mat;
}
