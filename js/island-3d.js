"use strict";

/* =========================================
   TWINN UNIVERSE 3D
   Fantasy Voxel Islands
   Three.js 0.180.0
========================================= */

(async function () {
    const UNIVERSE = document.querySelector("#universe-screen");

    if (!UNIVERSE) return;

    const THREE_URL =
        "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

    let THREE;

    try {
        THREE = await import(THREE_URL);
    } catch (error) {
        console.warn("Three.js could not be loaded:", error);
        return;
    }

    let scene;
    let camera;
    let renderer;
    let clock;

    let sceneElement;
    let controlsElement;
    let hintElement;

    let animationFrame = null;
    let resizeObserver = null;
    let mutationObserver = null;

    let isRunning = false;
    let isTransitioning = false;
    let lastFrame = 0;

    const islandGroups = {};
    const buttonElements = {};
    const animatedObjects = [];
    const floatingPetals = [];

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const cameraTarget = new THREE.Vector3(0, 0, 0);
    const cameraDestination = new THREE.Vector3(0, 0, 26);

    const originalCameraPosition = new THREE.Vector3(0, 0, 26);
    const originalCameraTarget = new THREE.Vector3(0, 0, 0);

    const ISLANDS = [
        {
            id: "minecraft",
            label: "⛏️ Minecraft World",
            color: "#8ee6a6"
        },
        {
            id: "notebook",
            label: "📚 Twinn Notebook",
            color: "#ffd28e"
        },
        {
            id: "memory",
            label: "🌸 Memory Island",
            color: "#ff91c8"
        },
        {
            id: "roblox",
            label: "🎮 Our Roblox World",
            color: "#9bd8ff"
        },
    ];

    /* =====================================
       BASIC HELPERS
    ===================================== */

    function createBox(parent, x, y, z, sx, sy, sz, color) {
        const geometry = new THREE.BoxGeometry(sx, sy, sz);

        const material = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.9,
            metalness: 0
        });

        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.set(x, y, z);
        mesh.castShadow = false;
        mesh.receiveShadow = false;

        parent.add(mesh);

        return mesh;
    }

    function createSphere(parent, x, y, z, radius, color) {
        const geometry = new THREE.SphereGeometry(radius, 7, 6);

        const material = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.85
        });

        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.set(x, y, z);
        parent.add(mesh);

        return mesh;
    }

    function createVoxelTree(parent, x, y, z, options = {}) {
        const scale = options.scale || 1;
        const leafColor = options.leafColor || "#3d9958";
        const trunkColor = options.trunkColor || "#79502f";

        const tree = new THREE.Group();
        tree.position.set(x, y, z);
        parent.add(tree);

        createBox(
            tree,
            0,
            0.55 * scale,
            0,
            0.28 * scale,
            1.1 * scale,
            0.28 * scale,
            trunkColor
        );

        createBox(
            tree,
            0,
            1.35 * scale,
            0,
            1.05 * scale,
            0.85 * scale,
            1.05 * scale,
            leafColor
        );

        createBox(
            tree,
            0,
            1.95 * scale,
            0,
            0.75 * scale,
            0.55 * scale,
            0.75 * scale,
            leafColor
        );

        createBox(
            tree,
            -0.35 * scale,
            1.55 * scale,
            0.12 * scale,
            0.35 * scale,
            0.45 * scale,
            0.35 * scale,
            leafColor
        );

        createBox(
            tree,
            0.35 * scale,
            1.55 * scale,
            -0.12 * scale,
            0.35 * scale,
            0.45 * scale,
            0.35 * scale,
            leafColor
        );

        return tree;
    }

    function createFlower(parent, x, y, z, color) {
        const flower = new THREE.Group();
        flower.position.set(x, y, z);
        parent.add(flower);

        createBox(
            flower,
            0,
            0.12,
            0,
            0.07,
            0.25,
            0.07,
            "#4f9b58"
        );

        createBox(
            flower,
            0,
            0.28,
            0,
            0.17,
            0.12,
            0.17,
            color
        );

        createBox(
            flower,
            0,
            0.36,
            0,
            0.08,
            0.07,
            0.08,
            "#ffe99b"
        );
    }

    function createFloatingRock(parent, x, y, z, sx, sy, sz, color) {
        return createBox(
            parent,
            x,
            y,
            z,
            sx,
            sy,
            sz,
            color
        );
    }

    /* =====================================
       FLOATING ISLAND BASE
    ===================================== */

    function createIslandBase(parent, options = {}) {
        const grass = options.grass || "#73b85e";
        const dirt = options.dirt || "#805332";
        const stone = options.stone || "#55516d";

        createBox(
            parent,
            0,
            -0.25,
            0,
            6.2,
            0.65,
            5.1,
            dirt
        );

        createBox(
            parent,
            0,
            -0.62,
            0,
            5.6,
            0.25,
            4.65,
            stone
        );

        createBox(
            parent,
            0,
            0.12,
            0,
            6.35,
            0.22,
            5.25,
            grass
        );

        /* Lower floating rock layers */

        createFloatingRock(
            parent,
            -1.7,
            -1.15,
            0,
            1.2,
            0.7,
            1.3,
            stone
        );

        createFloatingRock(
            parent,
            1.5,
            -1.15,
            0.3,
            1.4,
            0.75,
            1.1,
            stone
        );

        createFloatingRock(
            parent,
            0,
            -1.55,
            -0.3,
            1.5,
            0.8,
            1.2,
            dirt
        );

        createFloatingRock(
            parent,
            -2.5,
            -0.9,
            -0.7,
            0.7,
            0.5,
            0.8,
            stone
        );

        createFloatingRock(
            parent,
            2.4,
            -0.95,
            -0.8,
            0.8,
            0.5,
            0.7,
            stone
        );

        /* Small grass patches */

        createBox(
            parent,
            -2.4,
            0.28,
            1.6,
            0.8,
            0.12,
            0.7,
            grass
        );

        createBox(
            parent,
            2.35,
            0.28,
            -1.55,
            0.85,
            0.12,
            0.8,
            grass
        );
    }

    /* =====================================
       MINECRAFT ANIMALS
    ===================================== */

    function createCow(parent, x, y, z) {
        const cow = new THREE.Group();
        cow.position.set(x, y, z);
        parent.add(cow);

        createBox(
            cow,
            0,
            0.48,
            0,
            0.85,
            0.58,
            0.48,
            "#f2eee2"
        );

        createBox(
            cow,
            0.48,
            0.62,
            0,
            0.4,
            0.43,
            0.43,
            "#f2eee2"
        );

        createBox(
            cow,
            0.67,
            0.48,
            0.02,
            0.13,
            0.16,
            0.3,
            "#d8898c"
        );

        createBox(
            cow,
            0.38,
            0.84,
            -0.12,
            0.12,
            0.18,
            0.12,
            "#f3eee4"
        );

        createBox(
            cow,
            0.38,
            0.84,
            0.12,
            0.12,
            0.18,
            0.12,
            "#f3eee4"
        );

        /* Black patches */

        createBox(
            cow,
            -0.18,
            0.69,
            0.245,
            0.24,
            0.22,
            0.025,
            "#39333a"
        );

        createBox(
            cow,
            0.05,
            0.36,
            -0.245,
            0.22,
            0.2,
            0.025,
            "#39333a"
        );

        /* Eyes */

        createBox(
            cow,
            0.69,
            0.68,
            0.22,
            0.07,
            0.07,
            0.035,
            "#29232b"
        );

        createBox(
            cow,
            0.69,
            0.68,
            -0.22,
            0.07,
            0.07,
            0.035,
            "#29232b"
        );

        /* Legs */

        [-0.27, 0.27].forEach((zPos) => {
            [-0.27, 0.27].forEach((xPos) => {
                createBox(
                    cow,
                    xPos,
                    0.12,
                    zPos,
                    0.16,
                    0.38,
                    0.16,
                    "#e9e3d8"
                );
            });
        });

        animatedObjects.push({
            object: cow,
            type: "animal",
            baseY: y,
            speed: 1.3,
            amplitude: 0.025
        });

        return cow;
    }

    function createPig(parent, x, y, z) {
        const pig = new THREE.Group();
        pig.position.set(x, y, z);
        parent.add(pig);

        createBox(
            pig,
            0,
            0.42,
            0,
            0.82,
            0.48,
            0.5,
            "#e99aaa"
        );

        createBox(
            pig,
            0.43,
            0.48,
            0,
            0.38,
            0.38,
            0.42,
            "#efa9b8"
        );

        createBox(
            pig,
            0.62,
            0.39,
            0,
            0.16,
            0.19,
            0.3,
            "#c96e88"
        );

        createBox(
            pig,
            0.36,
            0.75,
            0.14,
            0.17,
            0.18,
            0.12,
            "#efa9b8"
        );

        createBox(
            pig,
            0.36,
            0.75,
            -0.14,
            0.17,
            0.18,
            0.12,
            "#efa9b8"
        );

        createBox(
            pig,
            0.5,
            0.56,
            0.22,
            0.055,
            0.055,
            0.035,
            "#39242e"
        );

        createBox(
            pig,
            0.5,
            0.56,
            -0.22,
            0.055,
            0.055,
            0.035,
            "#39242e"
        );

        [-0.25, 0.25].forEach((zPos) => {
            [-0.24, 0.24].forEach((xPos) => {
                createBox(
                    pig,
                    xPos,
                    0.12,
                    zPos,
                    0.15,
                    0.3,
                    0.15,
                    "#d9879d"
                );
            });
        });

        animatedObjects.push({
            object: pig,
            type: "animal",
            baseY: y,
            speed: 1.1,
            amplitude: 0.025
        });

        return pig;
    }

    function createChicken(parent, x, y, z) {
        const chicken = new THREE.Group();
        chicken.position.set(x, y, z);
        parent.add(chicken);

        createBox(
            chicken,
            0,
            0.35,
            0,
            0.42,
            0.45,
            0.38,
            "#fffaf0"
        );

        createBox(
            chicken,
            0.16,
            0.68,
            0,
            0.3,
            0.3,
            0.3,
            "#fffaf0"
        );

        createBox(
            chicken,
            0.34,
            0.61,
            0,
            0.16,
            0.1,
            0.12,
            "#f3a13e"
        );

        createBox(
            chicken,
            0.13,
            0.87,
            0,
            0.1,
            0.13,
            0.1,
            "#e45b63"
        );

        createBox(
            chicken,
            0.21,
            0.7,
            0.14,
            0.055,
            0.055,
            0.035,
            "#25202b"
        );

        createBox(
            chicken,
            0.21,
            0.7,
            -0.14,
            0.055,
            0.055,
            0.035,
            "#25202b"
        );

        [-0.12, 0.12].forEach((zPos) => {
            createBox(
                chicken,
                0,
                0.08,
                zPos,
                0.06,
                0.16,
                0.06,
                "#e5a13d"
            );
        });

        animatedObjects.push({
            object: chicken,
            type: "animal",
            baseY: y,
            speed: 2.2,
            amplitude: 0.035
        });

        return chicken;
    }

    /* =====================================
       MINECRAFT HOUSE
    ===================================== */

    function createMinecraftHouse(parent) {
        const house = new THREE.Group();
        house.position.set(-0.55, 0.25, -0.55);
        parent.add(house);

        /* Foundation */

        createBox(
            house,
            0,
            0.12,
            0,
            2.15,
            0.25,
            1.85,
            "#8b7355"
        );

        /* Wooden walls */

        createBox(
            house,
            0,
            0.95,
            0,
            1.85,
            1.45,
            1.55,
            "#bd8952"
        );

        /* Front wall decoration */

        createBox(
            house,
            0,
            1.02,
            0.79,
            1.8,
            1.25,
            0.08,
            "#c99860"
        );

        /* Door */

        createBox(
            house,
            0,
            0.76,
            0.85,
            0.43,
            1.05,
            0.1,
            "#633d2c"
        );

        createBox(
            house,
            0.13,
            0.76,
            0.92,
            0.045,
            0.045,
            0.025,
            "#e7c66b"
        );

        /* Windows */

        [-0.62, 0.62].forEach((x) => {
            createBox(
                house,
                x,
                1.12,
                0.85,
                0.35,
                0.38,
                0.08,
                "#8ee7f2"
            );

            createBox(
                house,
                x,
                1.12,
                0.91,
                0.07,
                0.43,
                0.035,
                "#765039"
            );

            createBox(
                house,
                x,
                1.12,
                0.92,
                0.4,
                0.06,
                0.035,
                "#765039"
            );
        });

        /* Roof */

        createBox(
            house,
            0,
            1.82,
            0,
            2.3,
            0.25,
            1.95,
            "#75422e"
        );

        createBox(
            house,
            0,
            2.02,
            0,
            1.9,
            0.22,
            1.65,
            "#934c38"
        );

        createBox(
            house,
            0,
            2.17,
            0,
            1.35,
            0.2,
            1.3,
            "#a65b42"
        );

        createBox(
            house,
            0,
            2.28,
            0,
            0.7,
            0.18,
            0.9,
            "#b66c4b"
        );

        /* Chimney */

        createBox(
            house,
            -0.65,
            2.12,
            -0.35,
            0.32,
            0.8,
            0.32,
            "#8c5547"
        );

        createBox(
            house,
            -0.65,
            2.55,
            -0.35,
            0.4,
            0.12,
            0.4,
            "#65404a"
        );

        /* Small front steps */

        createBox(
            house,
            0,
            0.18,
            1.12,
            0.75,
            0.12,
            0.35,
            "#b5a18b"
        );

        createBox(
            house,
            0,
            0.08,
            1.35,
            0.95,
            0.1,
            0.3,
            "#9c8b7d"
        );

        /* Roof accent */

        createBox(
            house,
            0,
            2.42,
            0,
            0.35,
            0.08,
            0.4,
            "#d5a45e"
        );
    }

    /* =====================================
       MINECRAFT WORLD ISLAND
    ===================================== */

    function createMinecraftIsland() {
        const island = new THREE.Group();

        createIslandBase(island, {
            grass: "#72b95f",
            dirt: "#865734",
            stone: "#555568"
        });

        createMinecraftHouse(island);

        /* Trees */

        createVoxelTree(island, -2.2, 0.22, -1.25, {
            scale: 0.85,
            leafColor: "#388a4c"
        });

        createVoxelTree(island, 2.15, 0.22, -1.35, {
            scale: 0.75,
            leafColor: "#4b9c56"
        });

        createVoxelTree(island, 2.25, 0.22, 1.35, {
            scale: 0.65,
            leafColor: "#397d48"
        });

        /* Fence */

        [-1.5, -1.05, -0.6].forEach((x) => {
            createBox(
                island,
                x,
                0.48,
                1.8,
                0.09,
                0.5,
                0.09,
                "#a66d3d"
            );
        });

        createBox(
            island,
            -1.05,
            0.55,
            1.8,
            1.1,
            0.1,
            0.1,
            "#bd8a52"
        );

        createBox(
            island,
            -1.05,
            0.34,
            1.8,
            1.1,
            0.1,
            0.1,
            "#bd8a52"
        );

        /* Animals */

        createCow(island, 1.25, 0.22, 1.0);
        createPig(island, -2.05, 0.22, 0.75);
        createChicken(island, 0.9, 0.22, -1.85);
        createChicken(island, 1.35, 0.22, -1.85);

        /* Flowers */

        createFlower(island, -2.7, 0.22, 0.2, "#f4d66e");
        createFlower(island, 2.65, 0.22, 0.3, "#e99ac4");
        createFlower(island, -1.85, 0.22, -2.0, "#f1a2c9");
        createFlower(island, 1.8, 0.22, 2.0, "#f5d76f");

        /* Small stone path */

        for (let i = 0; i < 4; i++) {
            createBox(
                island,
                0,
                0.26,
                1.55 + i * 0.28,
                0.45,
                0.08,
                0.25,
                "#b5a99c"
            );
        }

        return island;
    }

    /* =====================================
       LIBRARY DETAILS
    ===================================== */

    function createBookshelf(parent, x, y, z) {
        const shelf = new THREE.Group();
        shelf.position.set(x, y, z);
        parent.add(shelf);

        createBox(
            shelf,
            0,
            0.65,
            0,
            0.95,
            1.3,
            0.2,
            "#75462e"
        );

        [0.2, 0.62, 1.04].forEach((height) => {
            createBox(
                shelf,
                0,
                height,
                0.13,
                1.0,
                0.08,
                0.12,
                "#b47a49"
            );
        });

        const bookColors = [
            "#b94f61",
            "#4d8c9d",
            "#d6a64c",
            "#6b65a5",
            "#49835c",
            "#d17c45"
        ];

        [0.12, 0.52, 0.94].forEach((height, row) => {
            for (let i = 0; i < 4; i++) {
                const color =
                    bookColors[(i + row) % bookColors.length];

                createBox(
                    shelf,
                    -0.35 + i * 0.22,
                    height,
                    0.13,
                    0.16,
                    0.27 + (i % 2) * 0.06,
                    0.1,
                    color
                );
            }
        });
    }

    function createLibraryBuilding(parent) {
        const library = new THREE.Group();
        library.position.set(0, 0.25, -0.45);
        parent.add(library);

        /* Foundation */

        createBox(
            library,
            0,
            0.12,
            0,
            3.2,
            0.25,
            2.5,
            "#9b8268"
        );

        /* Main building */

        createBox(
            library,
            0,
            1.05,
            0,
            2.8,
            1.8,
            2.1,
            "#b78352"
        );

        /* Upper level */

        createBox(
            library,
            0,
            2.0,
            -0.05,
            2.25,
            0.3,
            1.8,
            "#8b5c3f"
        );

        /* Entrance */

        createBox(
            library,
            0,
            0.83,
            1.08,
            0.65,
            1.35,
            0.12,
            "#52352f"
        );

        createBox(
            library,
            0,
            1.45,
            1.17,
            0.65,
            0.12,
            0.08,
            "#d7a45e"
        );

        /* Warm windows */

        [-0.9, 0.9].forEach((x) => {
            createBox(
                library,
                x,
                1.12,
                1.08,
                0.55,
                0.75,
                0.08,
                "#f7c977"
            );

            createBox(
                library,
                x,
                1.12,
                1.14,
                0.08,
                0.8,
                0.035,
                "#69462f"
            );

            createBox(
                library,
                x,
                1.12,
                1.15,
                0.6,
                0.08,
                0.035,
                "#69462f"
            );
        });

        /* Roof */

        createBox(
            library,
            0,
            2.25,
            0,
            3.15,
            0.24,
            2.45,
            "#633f38"
        );

        createBox(
            library,
            0,
            2.43,
            0,
            2.65,
            0.2,
            2.15,
            "#825044"
        );

        createBox(
            library,
            0,
            2.58,
            0,
            2.0,
            0.2,
            1.8,
            "#9c6250"
        );

        createBox(
            library,
            0,
            2.73,
            0,
            1.3,
            0.18,
            1.4,
            "#b77a57"
        );

        /* Roof tower */

        createBox(
            library,
            0,
            3.02,
            -0.1,
            0.55,
            0.45,
            0.55,
            "#b78352"
        );

        createBox(
            library,
            0,
            3.28,
            -0.1,
            0.8,
            0.15,
            0.8,
            "#633f38"
        );

        /* Exterior pillars */

        [-1.25, 1.25].forEach((x) => {
            createBox(
                library,
                x,
                0.95,
                1.08,
                0.16,
                1.7,
                0.16,
                "#e0bb83"
            );
        });

        /* Decorative sign */

        createBox(
            library,
            0,
            1.75,
            1.18,
            0.75,
            0.28,
            0.08,
            "#6c4435"
        );

        createBox(
            library,
            0,
            1.75,
            1.23,
            0.4,
            0.07,
            0.025,
            "#f2d18b"
        );
    }

    function createNotebookIsland() {
        const island = new THREE.Group();

        createIslandBase(island, {
            grass: "#779b70",
            dirt: "#79604b",
            stone: "#56566c"
        });

        createLibraryBuilding(island);

        /* Outdoor bookshelves */

        createBookshelf(island, -2.15, 0.22, 0.5);
        createBookshelf(island, 2.05, 0.22, 0.35);

        /* Reading tables */

        createBox(
            island,
            -1.85,
            0.68,
            1.75,
            0.9,
            0.13,
            0.65,
            "#8b5c3c"
        );

        createBox(
            island,
            -2.15,
            0.4,
            1.75,
            0.12,
            0.5,
            0.12,
            "#67452f"
        );

        createBox(
            island,
            -1.55,
            0.4,
            1.75,
            0.12,
            0.5,
            0.12,
            "#67452f"
        );

        /* Books on the table */

        createBox(
            island,
            -1.9,
            0.81,
            1.72,
            0.25,
            0.1,
            0.18,
            "#b34d64"
        );

        createBox(
            island,
            -1.58,
            0.84,
            1.72,
            0.22,
            0.1,
            0.18,
            "#4f8498"
        );

        /* Lamps */

        [-1.9, 1.9].forEach((x) => {
            createBox(
                island,
                x,
                0.48,
                1.95,
                0.12,
                0.4,
                0.12,
                "#604332"
            );

            createBox(
                island,
                x,
                0.75,
                1.95,
                0.3,
                0.2,
                0.3,
                "#ffcf7b"
            );
        });

        /* Trees and garden */

        createVoxelTree(island, -2.4, 0.22, -1.55, {
            scale: 0.65,
            leafColor: "#477e5b"
        });

        createVoxelTree(island, 2.5, 0.22, -1.5, {
            scale: 0.7,
            leafColor: "#56885e"
        });

        createFlower(island, -2.6, 0.22, 1.45, "#f3d37c");
        createFlower(island, 2.55, 0.22, 1.55, "#d89ac1");

        return island;
    }

    /* =====================================
       PINK CHERRY BLOSSOM TREE
    ===================================== */

    function createPinkTree(parent, x, y, z) {
        const tree = new THREE.Group();
        tree.position.set(x, y, z);
        parent.add(tree);

        /* Trunk */

        createBox(
            tree,
            0,
            1.0,
            0,
            0.42,
            2.0,
            0.42,
            "#795044"
        );

        /* Branches */

        createBox(
            tree,
            -0.55,
            1.65,
            0,
            0.9,
            0.22,
            0.22,
            "#795044"
        );

        createBox(
            tree,
            0.55,
            1.85,
            0,
            0.9,
            0.22,
            0.22,
            "#795044"
        );

        createBox(
            tree,
            0,
            2.15,
            -0.35,
            0.22,
            0.8,
            0.22,
            "#795044"
        );

        /* Pink blossom clusters */

        const blossoms = [
            [-0.85, 2.15, 0],
            [0.85, 2.25, 0],
            [0, 2.75, 0],
            [-0.35, 2.45, 0.5],
            [0.45, 2.55, -0.45],
            [-0.8, 2.65, -0.3],
            [0.8, 2.75, 0.3],
            [0, 2.35, -0.65]
        ];

        blossoms.forEach((position, index) => {
            const shade = [
                "#ff9dcc",
                "#f58dbd",
                "#ffc0dc",
                "#e982b7"
            ][index % 4];

            createBox(
                tree,
                position[0],
                position[1],
                position[2],
                0.9,
                0.65,
                0.9,
                shade
            );
        });

        /* Highlight blossoms */

        createBox(
            tree,
            -0.85,
            2.45,
            0.45,
            0.35,
            0.25,
            0.35,
            "#ffd0e5"
        );

        createBox(
            tree,
            0.75,
            2.95,
            -0.2,
            0.35,
            0.25,
            0.35,
            "#ffd0e5"
        );

        createBox(
            tree,
            -0.1,
            3.15,
            0.25,
            0.4,
            0.25,
            0.4,
            "#ffc0dc"
        );

        animatedObjects.push({
            object: tree,
            type: "tree",
            baseY: y,
            speed: 0.7,
            amplitude: 0.025
        });

        return tree;
    }


    function createRobloxHouse(parent) {
        const house = new THREE.Group();
        house.position.set(-0.65, 0.22, -0.55);
        parent.add(house);

        // Ground floor walls and foundation
        createBox(house, 0, 0.22, 0, 2.45, 0.22, 2.05, "#8b7355");
        createBox(house, 0, 1.05, 0, 2.2, 1.45, 1.85, "#e7d8c8");
        // Upper floor
        createBox(house, 0, 1.88, 0, 2.35, 0.18, 2.0, "#795b50");
        createBox(house, 0, 2.65, 0, 2.12, 1.35, 1.78, "#f2dfd2");
        // Front facade accents
        createBox(house, 0, 1.03, 0.94, 2.22, 1.48, 0.08, "#f0e2d7");
        createBox(house, 0, 2.64, 0.91, 2.16, 1.3, 0.08, "#f7e9df");
        // Door and balcony rail
        createBox(house, 0, 0.72, 1.02, 0.48, 1.0, 0.1, "#80543f");
        createBox(house, 0, 2.0, 1.08, 1.35, 0.12, 0.35, "#9a7565");
        [-0.55, -0.28, 0, 0.28, 0.55].forEach(x =>
            createBox(house, x, 2.22, 1.2, 0.07, 0.42, 0.07, "#e9d8c8")
        );
        // Windows on both levels
        [-0.72, 0.72].forEach(x => {
            createBox(house, x, 1.22, 1.0, 0.48, 0.48, 0.1, "#8ed9ed");
            createBox(house, x, 2.78, 0.98, 0.48, 0.48, 0.1, "#8ed9ed");
            createBox(house, x, 1.22, 1.07, 0.07, 0.55, 0.05, "#795b50");
            createBox(house, x, 2.78, 1.05, 0.07, 0.55, 0.05, "#795b50");
        });
        // Roof and chimney
        createBox(house, 0, 3.42, 0, 2.55, 0.22, 2.15, "#76516c");
        createBox(house, 0, 3.58, 0, 1.9, 0.18, 1.65, "#986b83");
        createBox(house, -0.78, 3.72, -0.45, 0.28, 0.65, 0.28, "#a97875");
        // Side pathway
        createBox(parent, -0.6, 0.26, 1.7, 1.15, 0.08, 1.4, "#d5b9a6");
        return house;
    }

    function createRobloxIsland() {
        const island = new THREE.Group();
        createIslandBase(island, {
            grass: "#8bbf9a",
            dirt: "#705b64",
            stone: "#4e5268"
        });
        createRobloxHouse(island);
        createPinkTree(island, 2.0, 0.22, -1.05);
        // Garden flowers and small lanterns
        [[-2.45, 0.22, -1.5], [2.55, 0.22, 1.35], [-1.9, 0.22, 1.75], [0.8, 0.22, 2.0]]
            .forEach((pos, i) => createFlower(island, pos[0], pos[1], pos[2],
                ["#ffacd0", "#f7d6e5", "#eaa4ca", "#fff0b5"][i]));
        [-2.4, 2.35].forEach(x => {
            createBox(island, x, 0.55, 1.2, 0.12, 0.48, 0.12, "#765b48");
            createBox(island, x, 0.84, 1.2, 0.28, 0.18, 0.28, "#ffe0a1");
        });
        return island;
    }

    function createMemoryIsland() {
        const island = new THREE.Group();

        createIslandBase(island, {
            grass: "#d88eb5",
            dirt: "#80536d",
            stone: "#59516f"
        });

        /* Main pink tree */

        createPinkTree(island, 0, 0.22, -0.15);

        /* Pink garden */

        const flowerColors = [
            "#ff9ecb",
            "#ffc4df",
            "#e984b6",
            "#f6b6d4"
        ];

        const flowerPositions = [
            [-2.2, 0.22, -1.4],
            [2.1, 0.22, -1.3],
            [-2.45, 0.22, 0.9],
            [2.35, 0.22, 0.85],
            [-1.6, 0.22, 1.8],
            [1.6, 0.22, 1.8],
            [0.0, 0.22, 2.0]
        ];

        flowerPositions.forEach((position, index) => {
            createFlower(
                island,
                position[0],
                position[1],
                position[2],
                flowerColors[index % flowerColors.length]
            );
        });

        /* Small decorative stones */

        createBox(
            island,
            -2.3,
            0.3,
            -0.25,
            0.35,
            0.12,
            0.35,
            "#e9b2d0"
        );

        createBox(
            island,
            2.25,
            0.3,
            -0.35,
            0.4,
            0.12,
            0.4,
            "#e9b2d0"
        );

        /* Magical lanterns */

        [-1.65, 1.65].forEach((x) => {
            createBox(
                island,
                x,
                0.72,
                1.1,
                0.12,
                0.75,
                0.12,
                "#76506c"
            );

            createBox(
                island,
                x,
                1.15,
                1.1,
                0.35,
                0.25,
                0.35,
                "#ffcae3"
            );
        });

        return island;
    }

    /* =====================================
       FLOATING PETALS
    ===================================== */

    function createPetals() {
        const colors = [
            "#ff9ecb",
            "#ffc4df",
            "#f58fbd"
        ];

        for (let i = 0; i < 18; i++) {
            const petal = createBox(
                scene,
                (Math.random() - 0.5) * 13,
                Math.random() * 9 - 4,
                (Math.random() - 0.5) * 8,
                0.09,
                0.035,
                0.12,
                colors[i % colors.length]
            );

            floatingPetals.push({
                object: petal,
                speed: 0.25 + Math.random() * 0.35,
                sway: Math.random() * 2,
                startX: petal.position.x
            });
        }
    }

    /* =====================================
       STARS
    ===================================== */

    function createStars() {
        const starGeometry = new THREE.BufferGeometry();
        const starPositions = [];

        for (let i = 0; i < 450; i++) {
            starPositions.push(
                (Math.random() - 0.5) * 70,
                (Math.random() - 0.5) * 45,
                -10 - Math.random() * 25
            );
        }

        starGeometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(starPositions, 3)
        );

        const starMaterial = new THREE.PointsMaterial({
            color: "#ffffff",
            size: 0.075,
            transparent: true,
            opacity: 0.8,
            sizeAttenuation: true
        });

        const stars = new THREE.Points(
            starGeometry,
            starMaterial
        );

        scene.add(stars);
    }

    /* =====================================
       SCENE SETUP
    ===================================== */

    function createSceneElements() {
        sceneElement = document.createElement("div");
        sceneElement.id = "island-3d-scene";

        controlsElement = document.createElement("div");
        controlsElement.className = "island-3d-controls";

        hintElement = document.createElement("div");
        hintElement.className = "island-3d-hint";
        hintElement.textContent = "TOCA UNA ISLA PARA EXPLORAR ✨";

        UNIVERSE.appendChild(sceneElement);
        UNIVERSE.appendChild(controlsElement);
        UNIVERSE.appendChild(hintElement);

        UNIVERSE.classList.add("island-3d-active");
    }

    function createLights() {
        const ambient = new THREE.AmbientLight(
            "#ffffff",
            2.0
        );

        scene.add(ambient);

        const mainLight = new THREE.DirectionalLight(
            "#ffe8d2",
            2.1
        );

        mainLight.position.set(-7, 12, 10);
        scene.add(mainLight);

        const purpleLight = new THREE.PointLight(
            "#a98bff",
            18,
            35
        );

        purpleLight.position.set(0, -2, 8);
        scene.add(purpleLight);

        const pinkLight = new THREE.PointLight(
            "#ff91c8",
            12,
            20
        );

        pinkLight.position.set(0, 5, -4);
        scene.add(pinkLight);
    }

    function createIslands() {
        islandGroups.minecraft = createMinecraftIsland();
        islandGroups.notebook = createNotebookIsland();
        islandGroups.memory = createMemoryIsland();
        islandGroups.roblox = createRobloxIsland();

        Object.entries(islandGroups).forEach(([id, group]) => {
            group.userData.islandId = id;
            scene.add(group);
        });

        positionIslands();
    }

    /* =====================================
       TRIANGULAR ISLAND LAYOUT
    ===================================== */

    function positionIslands() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const landscape = width > height;

        if (landscape) {
            // Three-island layout.
            islandGroups.minecraft.position.set(-5.0, 2.7, 0);
            islandGroups.notebook.position.set(5.0, 2.7, 0);
            islandGroups.memory.position.set(-5.0, -3.8, 0);
            islandGroups.roblox.position.set(5.0, -3.8, 0);

            Object.values(islandGroups).forEach((group) => {
                group.scale.setScalar(0.68);
            });

            camera.position.set(0, 0, 33);
            camera.fov = 48;
        } else {
            // Compact three-island layout for portrait phones.
            islandGroups.minecraft.position.set(-3.05, 3.0, 0);
            islandGroups.notebook.position.set(3.05, 3.0, 0);
            islandGroups.memory.position.set(-3.05, -3.9, 0);
            islandGroups.roblox.position.set(3.05, -3.9, 0);

            Object.values(islandGroups).forEach((group) => {
                group.scale.setScalar(0.52);
            });

            camera.position.set(0, 0, 35);
            camera.fov = 50;
        }

        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();

        cameraDestination.copy(camera.position);
        cameraTarget.set(0, 0, 0);

        originalCameraPosition.copy(camera.position);
        originalCameraTarget.set(0, 0, 0);
    }

    /* =====================================
       BUTTONS
    ===================================== */

    function createIslandButtons() {
        ISLANDS.forEach((island) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "island-3d-button";
            button.dataset.island = island.id;
            button.textContent = island.label;

            button.style.borderColor = island.color;

            button.addEventListener("click", () => {
                enterIsland(island.id);
            });

            controlsElement.appendChild(button);

            buttonElements[island.id] = button;
        });
    }

    function updateButtonPositions() {
        if (!camera || !controlsElement) return;

        const width = window.innerWidth;
        const height = window.innerHeight;

        scene.updateMatrixWorld(true);

        Object.entries(islandGroups).forEach(([id, group]) => {
            const anchor = new THREE.Vector3(
                0,
                -2.0,
                0
            );

            anchor.applyMatrix4(group.matrixWorld);
            anchor.project(camera);

            const x = (anchor.x * 0.5 + 0.5) * width;
            const y = (-anchor.y * 0.5 + 0.5) * height;

            const button = buttonElements[id];

            if (!button) return;

            button.style.left = `${x}px`;
            button.style.top = `${y + 14}px`;
        });
    }

    /* =====================================
       CAMERA TRANSITION
    ===================================== */

    function enterIsland(id) {
        if (isTransitioning) return;

        const group = islandGroups[id];

        if (!group) return;

        isTransitioning = true;

        const destination = group.position.clone();

        cameraDestination.set(
            destination.x,
            destination.y + 0.7,
            14
        );

        cameraTarget.set(
            destination.x,
            destination.y + 0.4,
            0
        );

        hintElement.textContent = "EXPLORANDO... ✨";

        window.setTimeout(() => {
            const originalButton = document.querySelector(
                `[data-island="${id}"]`
            );

            if (
                originalButton &&
                !originalButton.classList.contains("island-3d-button")
            ) {
                originalButton.click();
            }

            isTransitioning = false;

            cameraDestination.copy(originalCameraPosition);
            cameraTarget.copy(originalCameraTarget);

            if (hintElement) {
                hintElement.textContent =
                    "TOCA UNA ISLA PARA EXPLORAR ✨";
            }
        }, 950);
    }

    /* =====================================
       TOUCH / CLICK ON 3D ISLANDS
    ===================================== */

    function handlePointerDown(event) {
        if (isTransitioning) return;

        const rect = renderer.domElement.getBoundingClientRect();

        pointer.x =
            ((event.clientX - rect.left) / rect.width) * 2 - 1;

        pointer.y =
            -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);

        const objects = Object.values(islandGroups);

        const hits = raycaster.intersectObjects(objects, true);

        if (!hits.length) return;

        let target = hits[0].object;

        while (target && !target.userData.islandId) {
            target = target.parent;
        }

        if (target && target.userData.islandId) {
            enterIsland(target.userData.islandId);
        }
    }

    /* =====================================
       ANIMATION
    ===================================== */

    function animate(time) {
        animationFrame = requestAnimationFrame(animate);

        if (!isRunning) return;

        /* Limit rendering on mobile */

        if (time - lastFrame < 33) return;
        lastFrame = time;

        const elapsed = clock.getElapsedTime();

        Object.entries(islandGroups).forEach(([id, group]) => {
            const isTopRow = id === "minecraft" || id === "notebook";
            const baseY = isTopRow ? (window.innerWidth > window.innerHeight ? 2.7 : 3.0) : -3.8;

            group.position.y =
                baseY +
                Math.sin(elapsed * 0.7 + (id === "memory" ? 2 : 0)) * 0.07;

            group.rotation.y =
                Math.sin(elapsed * 0.25 + (id === "notebook" ? 1 : 0)) * 0.025;
        });

        animatedObjects.forEach((item) => {
            if (item.type === "animal") {
                item.object.position.y =
                    item.baseY +
                    Math.sin(elapsed * item.speed) * item.amplitude;
            }

            if (item.type === "tree") {
                item.object.position.y =
                    item.baseY +
                    Math.sin(elapsed * item.speed) * item.amplitude;
            }
        });

        floatingPetals.forEach((petal) => {
            petal.object.position.y -= petal.speed * 0.006;

            petal.object.position.x =
                petal.startX +
                Math.sin(elapsed + petal.sway) * 0.25;

            petal.object.rotation.z += 0.006;

            if (petal.object.position.y < -7) {
                petal.object.position.y = 7;
            }
        });

        /* Smooth camera movement */

        camera.position.lerp(cameraDestination, 0.045);

        const currentLook = new THREE.Vector3();
        camera.getWorldDirection(currentLook);

        const currentTarget = camera.position.clone().add(
            currentLook.multiplyScalar(20)
        );

        currentTarget.lerp(cameraTarget, 0.045);
        camera.lookAt(currentTarget);

        updateButtonPositions();

        renderer.render(scene, camera);
    }

    /* =====================================
       RESIZE
    ===================================== */

    function handleResize() {
        if (!camera || !renderer) return;

        camera.aspect =
            window.innerWidth / window.innerHeight;

        camera.updateProjectionMatrix();

        renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );

        positionIslands();
        updateButtonPositions();
    }

    /* =====================================
       START / STOP
    ===================================== */

    function startScene() {
        if (isRunning || !renderer) return;

        isRunning = true;
        clock.start();

        if (!animationFrame) {
            animationFrame = requestAnimationFrame(animate);
        }
    }

    function stopScene() {
        isRunning = false;

        if (animationFrame) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }
    }

    function isUniverseVisible() {
        return !UNIVERSE.classList.contains("hidden");
    }

    function checkVisibility() {
        if (isUniverseVisible()) {
            startScene();
        } else {
            stopScene();
        }
    }

    /* =====================================
       INITIALIZE
    ===================================== */

    function initialize() {
        createSceneElements();

        scene = new THREE.Scene();
        scene.background = new THREE.Color("#100d20");
        scene.fog = new THREE.Fog("#100d20", 30, 75);

        camera = new THREE.PerspectiveCamera(
            48,
            window.innerWidth / window.innerHeight,
            0.1,
            100
        );

        camera.position.copy(originalCameraPosition);

        renderer = new THREE.WebGLRenderer({
            antialias: false,
            alpha: false,
            powerPreference: "low-power"
        });

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 1.5)
        );

        renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );

        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;

        sceneElement.appendChild(renderer.domElement);

        clock = new THREE.Clock();

        createLights();
        createStars();
        createIslands();
        createPetals();
        createIslandButtons();

        renderer.domElement.addEventListener(
            "pointerdown",
            handlePointerDown
        );

        window.addEventListener("resize", handleResize);

        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(UNIVERSE);

        mutationObserver = new MutationObserver(checkVisibility);

        mutationObserver.observe(UNIVERSE, {
            attributes: true,
            attributeFilter: ["class"]
        });

        updateButtonPositions();
        checkVisibility();
    }

    /* =====================================
       RUN
    ===================================== */

    try {
        initialize();
    } catch (error) {
        console.error("TWINN UNIVERSE 3D error:", error);

        stopScene();

        if (resizeObserver) {
            resizeObserver.disconnect();
        }

        if (mutationObserver) {
            mutationObserver.disconnect();
        }

        if (sceneElement) {
            sceneElement.remove();
        }

        if (controlsElement) {
            controlsElement.remove();
        }

        if (hintElement) {
            hintElement.remove();
        }

        UNIVERSE.classList.remove("island-3d-active");
    }
})();
