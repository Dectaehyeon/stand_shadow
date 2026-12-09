"use strict";

const canvas = document.getElementById("glCanvas");
const gl = canvas.getContext("webgl", { alpha: false });

if (!gl) {
    document.getElementById("status").textContent =
        "WebGL을 사용할 수 없습니다. 브라우저의 그래픽 가속 설정을 확인해 주세요.";
    document.querySelectorAll("button").forEach(button => button.disabled = true);
    throw new Error("WebGL을 사용할 수 없습니다.");
}

const vertexShaderSource = `
    attribute vec2 vPosition;
    uniform vec2 u_resolution;
    uniform vec2 u_translation;
    uniform vec2 u_scale;
    uniform float u_angle;

    void main() {
        vec2 p = vPosition * u_scale;
        float c = cos(u_angle);
        float s = sin(u_angle);
        p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
        p = p + u_translation;
        vec2 clip = p / u_resolution * 2.0 - 1.0;
        gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    }
`;

const fragmentShaderSource = `
    precision mediump float;
    uniform vec4 u_color;

    void main() {
        gl_FragColor = u_color;
    }
`;

function createShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
}

const program = gl.createProgram();
gl.attachShader(program, createShader(gl.VERTEX_SHADER, vertexShaderSource));
gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fragmentShaderSource));
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
}
gl.useProgram(program);

const positionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
const positionLoc = gl.getAttribLocation(program, "vPosition");
gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
gl.enableVertexAttribArray(positionLoc);

const resolutionLoc = gl.getUniformLocation(program, "u_resolution");
const translationLoc = gl.getUniformLocation(program, "u_translation");
const scaleLoc = gl.getUniformLocation(program, "u_scale");
const angleLoc = gl.getUniformLocation(program, "u_angle");
const colorLoc = gl.getUniformLocation(program, "u_color");
gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
gl.viewport(0, 0, canvas.width, canvas.height);
gl.clearColor(0.95, 0.93, 0.89, 1.0);
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

// 도형마다 위치, 크기, 회전 각도, 색상을 전달한다.
function drawShape(points, color, x = 0, y = 0, sx = 1, sy = 1, angle = 0) {
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STREAM_DRAW);
    gl.uniform2f(translationLoc, x, y);
    gl.uniform2f(scaleLoc, sx, sy);
    gl.uniform1f(angleLoc, angle * Math.PI / 180);
    gl.uniform4fv(colorLoc, color);
    gl.drawArrays(gl.TRIANGLE_FAN, 0, points.length / 2);
}

function rectangle(x, y, width, height, color, angle = 0) {
    drawShape([0, 0, 1, 0, 1, 1, 0, 1], color, x, y, width, height, angle);
}

function ellipse(x, y, rx, ry, color, angle = 0) {
    const points = [0, 0];
    for (let i = 0; i <= 40; i++) {
        const a = i * Math.PI * 2 / 40;
        points.push(Math.cos(a), Math.sin(a));
    }
    drawShape(points, color, x, y, rx, ry, angle);
}

const Lamp = {
    direction: "center",
    isOn: true,
    angle: 0,

    setDirection(direction) {
        this.direction = direction;
        if (direction === "left") this.angle = 25;
        else if (direction === "right") this.angle = -25;
        else this.angle = 0;
    },

    drawLight() {
        if (!this.isOn) return;
        drawShape([-38, 48, 38, 48, 150, 265, -150, 265],
            [1.0, 0.91, 0.53, 0.22], 450, 105, 1, 1, this.angle);
    },

    draw() {
        const dark = [0.25, 0.30, 0.32, 1];
        const green = [0.39, 0.48, 0.45, 1];
        ellipse(455, 354, 47, 12, dark);
        rectangle(448, 204, 13, 145, dark);
        rectangle(450, 110, 13, 107, dark, 8);
        ellipse(450, 208, 12, 12, green);
        ellipse(450, 105, 10, 10, dark);
        drawShape([-20, 0, 20, 0, 54, 52, -54, 52],
            green, 450, 105, 1, 1, this.angle);
        drawShape([-54, 48, 54, 48, 54, 56, -54, 56],
            dark, 450, 105, 1, 1, this.angle);
        drawShape([-42, 50, 42, 50, 42, 54, -42, 54],
            this.isOn ? [1, 0.91, 0.57, 1] : [0.65, 0.67, 0.65, 1],
            450, 105, 1, 1, this.angle);
    }
};

const Shadow = {
    offsetX: 0,
    depth: 16,
    cupWidth: 46,

    update(direction) {
        this.offsetX = 0;
        this.depth = 16;
        this.cupWidth = 46;
        if (direction === "left") this.offsetX = 90;
        if (direction === "right") this.offsetX = -90;
        if (direction !== "center") {
            this.depth = 34;
            this.cupWidth = 90;
        }
    },

    draw() {
        if (!Lamp.isOn) return;
        const gray = [0.24, 0.25, 0.27, 0.42];
        const dx = this.offsetX;
        drawShape([0, 0, 135, 0, 135 + dx, this.depth, dx, this.depth],
            gray, 235, 350);
        ellipse(625 + dx * 0.65, 356 + this.depth / 2,
            this.cupWidth, this.depth / 2 + 7, gray);
    }
};

const Scene = {
    drawDesk() {
        rectangle(0, 270, 900, 210, [0.89, 0.87, 0.82, 1]);
        rectangle(85, 405, 28, 75, [0.50, 0.38, 0.28, 1]);
        rectangle(787, 405, 28, 75, [0.50, 0.38, 0.28, 1]);
        drawShape([92, 292, 808, 292, 860, 410, 40, 410], [0.78, 0.64, 0.46, 1]);
        rectangle(40, 410, 820, 17, [0.60, 0.46, 0.33, 1]);
        rectangle(95, 302, 710, 2, [0.84, 0.71, 0.54, 1]);
    },

    drawBook() {
        rectangle(235, 324, 135, 27, [0.27, 0.41, 0.56, 1]);
        rectangle(242, 330, 124, 14, [0.96, 0.94, 0.87, 1]);
        rectangle(242, 336, 123, 1, [0.76, 0.76, 0.71, 1]);
        rectangle(235, 322, 137, 6, [0.33, 0.49, 0.66, 1]);
        rectangle(256, 314, 105, 10, [0.68, 0.38, 0.32, 1]);
        rectangle(262, 316, 97, 4, [0.95, 0.91, 0.82, 1]);
    },

    drawCup() {
        const cup = [0.90, 0.91, 0.84, 1];
        const rim = [0.72, 0.75, 0.68, 1];
        ellipse(665, 316, 21, 26, cup);
        ellipse(666, 316, 12, 17, [0.78, 0.64, 0.46, 1]);
        rectangle(590, 287, 70, 64, cup);
        ellipse(625, 351, 35, 9, cup);
        ellipse(625, 287, 35, 10, rim);
        ellipse(625, 287, 29, 6, [0.37, 0.27, 0.20, 1]);
        rectangle(598, 298, 5, 39, [0.97, 0.97, 0.92, 1]);
    },

    draw() {
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.drawDesk();
        Lamp.drawLight();
        Shadow.draw();
        Lamp.draw();
        this.drawBook();
        this.drawCup();
        updateControls();
    }
};

function updateControls() {
    const names = { left: "왼쪽", center: "가운데", right: "오른쪽" };
    document.querySelectorAll("[data-direction]").forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.direction === Lamp.direction));
    });
    document.getElementById("lightButton").textContent = Lamp.isOn ? "조명 끄기" : "조명 켜기";
    let shadowText = "그림자 표시 안 함";
    if (Lamp.isOn) {
        if (Lamp.direction === "center") shadowText = "짧은 그림자";
        else shadowText = Lamp.direction === "left" ? "오른쪽으로 긴 그림자" : "왼쪽으로 긴 그림자";
    }
    document.getElementById("status").textContent =
        "방향: " + names[Lamp.direction] + " / 조명: " + (Lamp.isOn ? "켜짐" : "꺼짐") + " / " + shadowText;
}

document.querySelectorAll("[data-direction]").forEach(button => {
    button.addEventListener("click", function () {
        Lamp.setDirection(this.dataset.direction);
        Shadow.update(Lamp.direction);
        Scene.draw();
    });
});

document.getElementById("lightButton").addEventListener("click", function () {
    Lamp.isOn = !Lamp.isOn;
    Scene.draw();
});

document.getElementById("resetButton").addEventListener("click", function () {
    Lamp.setDirection("center");
    Lamp.isOn = true;
    Shadow.update(Lamp.direction);
    Scene.draw();
});

Shadow.update(Lamp.direction);
Scene.draw();
