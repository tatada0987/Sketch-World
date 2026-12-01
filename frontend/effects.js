import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// 스테이지 효과 관리
export function createEffects(map) {

    const particles = [];
    const animations = [];

    let elapsed = 0;

    // 1. 목표 지점 표시 링
    const goalRing = new THREE.Mesh(

        new THREE.RingGeometry(
            0.95, 1.15, 32
        ),

        new THREE.MeshBasicMaterial({

            color: 0x6effb2,

            transparent: true,

            opacity: 0.8,

            side: THREE.DoubleSide,

            depthWrite: false
        })
    );

    goalRing.rotation.x = -Math.PI / 2;

    goalRing.position.set(

        map.goal.position.x,

        0.17,

        map.goal.position.z
    );

    map.root.add(goalRing);


    // 2. 파티클 생성
    function burst(position, color = 0xffd966) {

        const count = 60;

        const positions =
            new Float32Array(count * 3);

        const velocities = [];

        for (let i = 0; i < count; i++) {

            const index = i * 3;

            positions[index] = position.x;

            positions[index + 1] = position.y;

            positions[index + 2] = position.z;

            velocities.push(
                new THREE.Vector3(

                    (Math.random() - 0.5) * 4,

                    1.5 + Math.random() * 3,

                    (Math.random() - 0.5) * 4
                )
            );
        }

        const geometry =
            new THREE.BufferGeometry();

        geometry.setAttribute(

            'position',

            new THREE.BufferAttribute(
                positions, 3
            )
        );

        const material =
            new THREE.PointsMaterial({

                color,

                size: 0.13,

                transparent: true,

                opacity: 1,

                depthWrite: false,

                blending:
                    THREE.AdditiveBlending
            });

        const points = new THREE.Points(
            geometry,
            material
        );

        points.frustumCulled = false;

        map.root.add(points);

        particles.push({

            points,

            velocities,

            life: 1.2,

            duration: 1.2
        });
    }


    // 3. 물체 생성 애니메이션
    function reveal(object) {

        if (!object) {
            return;
        }

        const originalScale =
            object.scale.clone();

        object.scale.multiplyScalar(0.05);

        animations.push({

            type: 'reveal',

            object,

            originalScale,

            elapsed: 0,

            duration: 0.65
        });
    }


    // 4. 문 열기 애니메이션
    function openGate(gate) {

        if (!gate) {
            return;
        }

        gate.visible = true;

        animations.push({

            type: 'gate',

            object: gate,

            startY: gate.position.y,

            elapsed: 0,

            duration: 0.8
        });
    }


    // 5. 매 프레임 효과 갱신
    function update(dt) {

        elapsed += dt;

        // 목표 지점 강조 효과
        const pulse =
            1 + Math.sin(elapsed * 3) * 0.12;

        goalRing.scale.setScalar(pulse);

        goalRing.material.opacity =
            0.65 + Math.sin(elapsed * 3) * 0.2;


        // 강물 효과
        for (const wave of map.waves || []) {

            wave.scale.x =

                0.85 +
                Math.sin(
                    elapsed * 2 +
                    wave.position.z
                ) * 0.15;
        }


        // 물체 생성 및 문 열기
        for (
            let i = animations.length - 1;
            i >= 0;
            i--
        ) {

            const animation = animations[i];

            animation.elapsed += dt;

            const t = Math.min(

                animation.elapsed /
                animation.duration,

                1
            );

            // Ease-out 보간
            const eased =
                1 - Math.pow(1 - t, 3);

            if (animation.type === 'reveal') {

                animation.object.scale.copy(

                    animation.originalScale

                ).multiplyScalar(

                    0.05 + eased * 0.95
                );

            } else if (animation.type === 'gate') {

                animation.object.position.y =

                    animation.startY + eased * 3.5;
            }

            if (t >= 1) {

                if (animation.type === 'gate') {

                    animation.object.visible = false;
                }

                animations.splice(i, 1);
            }
        }


        // 파티클 이동 및 소멸
        for (
            let i = particles.length - 1;
            i >= 0;
            i--
        ) {

            const particle = particles[i];

            particle.life -= dt;

            if (particle.life <= 0) {

                map.root.remove(
                    particle.points
                );

                particle.points.geometry.dispose();

                particle.points.material.dispose();

                particles.splice(i, 1);

                continue;
            }

            const attribute =

                particle.points.geometry
                    .attributes.position;

            for (
                let j = 0;
                j < particle.velocities.length;
                j++
            ) {

                const v =
                    particle.velocities[j];

                v.y -= 4 * dt;

                attribute.array[j * 3] +=
                    v.x * dt;

                attribute.array[j * 3 + 1] +=
                    v.y * dt;

                attribute.array[j * 3 + 2] +=
                    v.z * dt;
            }

            attribute.needsUpdate = true;

            particle.points.material.opacity =

                particle.life /
                particle.duration;
        }
    }

    return {
        burst,
        reveal,
        openGate,
        update
    };
}