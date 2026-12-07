export const VERTEX_SHADER = `#version 300 es
// Один треугольник на весь экран, без буферов: координаты берутся из gl_VertexID
void main() {
	vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

/** @param octaves число октав основного поля: 3 (слабое железо) .. 5 */
export function fragmentShader(octaves: number): string {
	return `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;      // 0..1, начало слева снизу
uniform float u_mouseOn;   // 0..1 присутствие курсора
uniform float u_scroll;    // прокрутка, css px
uniform vec3 u_base, u_c0, u_c1, u_c2, u_c3, u_glow, u_glow2, u_line;
uniform float u_glowAmt, u_lineAmt, u_haloAmt;

#define OCT ${octaves}

float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);   // quintic: без заметных «клеток»
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
	           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// fbm с настраиваемым числом октав: мало октав = гладкое поле
float fbm(vec2 p, int n) {
	float v = 0.0, a = 0.5;
	mat2 m = mat2(1.6, 1.2, -1.2, 1.6);   // поворот+масштаб между октавами
	for (int i = 0; i < OCT; i++) {
		if (i >= n) break;
		v += a * noise(p);
		p = m * p;
		a *= 0.5;
	}
	return v;
}

void main() {
	vec2 uv = gl_FragCoord.xy / u_res;
	float aspect = u_res.x / u_res.y;
	vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 1.05;
	p.y -= u_scroll * 0.00016;   // поле плывёт при скролле
	float t = u_time * 0.045;

	// Курсор «притягивает» поле
	vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 1.05;
	vec2 dm = p - m;
	p -= dm * exp(-dot(dm, dm) * 4.0) * u_mouseOn * 0.2;

	// Доменное искажение: шум внутри шума (мягко, чтобы не было «мрамора»)
	vec2 q = vec2(fbm(p + vec2(0.0, t), 3), fbm(p + vec2(5.2, 1.3) - vec2(t, 0.0), 3));
	vec2 r = vec2(fbm(p + 1.5 * q + vec2(1.7, 9.2) + 0.6 * t, 3), fbm(p + 1.5 * q + vec2(8.3, 2.8) - 0.5 * t, 3));
	float f = fbm(p + 1.7 * r, OCT);
	float h = clamp(f * 1.6 - 0.2, 0.0, 1.0);

	// Туманности: тёмная база и редкие цветовые области
	vec3 col = u_base;
	col = mix(col, u_c0, smoothstep(0.15, 0.65, h) * 0.9);
	col = mix(col, u_c1, smoothstep(0.40, 0.85, h) * smoothstep(0.30, 0.70, q.x) * 0.8);
	col = mix(col, u_c2, smoothstep(0.45, 0.90, r.y) * smoothstep(0.20, 0.60, h) * 0.85);
	col = mix(col, u_c3, smoothstep(0.70, 1.00, r.x * h * 1.8) * 0.7);

	// Светящиеся ленты. Считаются по гладкому полю (2 октавы), поэтому это длинные плавные кривые;
	// цвет ленты плывёт от glow к glow2 вдоль поля.
	vec3 ribbonCol = mix(u_glow, u_glow2, smoothstep(0.25, 0.75, q.y));
	float g = fbm(p * 0.85 + 1.4 * r + vec2(0.0, -t * 0.6), 2);
	float d = abs(g - 0.5);
	float ribbon = exp(-d * 9.0) * 0.22 + exp(-d * 34.0) * 0.2 + exp(-d * 110.0) * 0.5;
	col = mix(col, ribbonCol, clamp(ribbon * u_glowAmt * (0.4 + 0.6 * smoothstep(0.2, 0.7, h)), 0.0, 1.0));

	// Второй, более далёкий слой лент даёт глубину
	float g2 = fbm(p * 1.6 - 1.2 * r + vec2(t * 0.4, 0.0) + 7.0, 2);
	col = mix(col, ribbonCol, exp(-abs(g2 - 0.5) * 60.0) * u_glowAmt * 0.26);

	// Редкие тонкие контуры; ширина по fwidth, поэтому ровные на любом разрешении
	float lv = f * 7.0;
	float line = 1.0 - smoothstep(0.0, fwidth(lv) * 1.3, 0.5 - abs(fract(lv) - 0.5));
	col = mix(col, u_line, line * u_lineAmt * (0.3 + 0.7 * h));

	// Свет вокруг курсора
	col = mix(col, ribbonCol, exp(-dot(dm, dm) * 5.5) * u_mouseOn * u_haloAmt);

	// Мягкая виньетка и дизеринг против бэндинга
	col *= mix(1.0, 0.8, smoothstep(0.55, 1.15, length((uv - 0.5) * vec2(1.0, 1.2))));
	col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) / 255.0;

	outColor = vec4(col, 1.0);
}`
}
