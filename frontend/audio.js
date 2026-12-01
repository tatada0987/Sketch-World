// Web Audio API 사운드 관리자

export class GameAudio {

    constructor() {

        this.context = null;

        this.master = null;

        this.muted = false;

        this.musicTimer = 0;

        this.musicIndex = 0;

        // 스테이지별 배경 음악 음계
        this.melodies = {

            river: [
                60, 64, 67, 72,
                67, 64, 62, 65,
                69, 74, 69, 65
            ],

            cave: [
                48, 55, 51, 58,
                48, 55, 50, 57
            ],

            gate: [
                50, 57, 53, 60,
                55, 62, 57, 65
            ]
        };
    }


    // 1. 오디오 시스템 활성화
    async unlock() {

        try {

            const AudioContext =

                window.AudioContext ||

                window.webkitAudioContext;

            if (!AudioContext) {
                return;
            }

            if (!this.context) {

                this.context =
                    new AudioContext();

                this.master =
                    this.context.createGain();

                this.master.gain.value =
                    this.muted ? 0 : 0.5;

                this.master.connect(
                    this.context.destination
                );
            }

            if (
                this.context.state !== 'running'
            ) {

                await this.context.resume();
            }

        } catch (error) {

            console.warn(
                '오디오 초기화 실패:',
                error
            );
        }
    }


    // 2. 개별 음 생성
    tone(
        frequency,
        duration = 0.2,
        volume = 0.08,
        type = 'sine',
        delay = 0
    ) {

        if (
            !this.context ||
            this.context.state !== 'running' ||
            this.muted
        ) {
            return;
        }

        const oscillator =
            this.context.createOscillator();

        const gain =
            this.context.createGain();

        const now =
            this.context.currentTime + delay;

        oscillator.type = type;

        oscillator.frequency.value =
            frequency;

        gain.gain.setValueAtTime(
            0.0001,
            now
        );

        gain.gain.exponentialRampToValueAtTime(
            volume,
            now + 0.025
        );

        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + duration
        );

        oscillator.connect(gain);

        gain.connect(this.master);

        oscillator.start(now);

        oscillator.stop(
            now + duration + 0.03
        );

        oscillator.onended = () => {

            oscillator.disconnect();

            gain.disconnect();
        };
    }


    // 3. MIDI 음 번호를 주파수로 변환
    note(
        midi,
        duration,
        volume,
        type,
        delay = 0
    ) {

        const frequency =

            440 * Math.pow(
                2,
                (midi - 69) / 12
            );

        this.tone(
            frequency,
            duration,
            volume,
            type,
            delay
        );
    }


    // 4. 효과음
    playEffect(name) {

        switch (name) {

            case 'click':

                this.note(
                    72, 0.1, 0.08, 'sine'
                );

                break;

            case 'success':

                [60, 64, 67, 76].forEach(
                    (note, i) => {

                        this.note(
                            note,
                            0.25,
                            0.12,
                            'triangle',
                            i * 0.08
                        );
                    }
                );

                break;

            case 'failure':

                this.note(
                    52, 0.2, 0.08, 'triangle'
                );

                this.note(
                    48, 0.25, 0.08,
                    'triangle', 0.12
                );

                break;

            case 'clear':

                [60, 64, 67, 72, 76].forEach(
                    (note, i) => {

                        this.note(
                            note,
                            0.35,
                            0.12,
                            'triangle',
                            i * 0.13
                        );
                    }
                );

                break;
        }
    }


    // 5. 배경 음악 진행
    update(dt, stageType) {

        if (
            this.muted ||
            !this.context ||
            this.context.state !== 'running'
        ) {
            return;
        }

        const melody =
            this.melodies[stageType];

        if (!melody) {
            return;
        }

        this.musicTimer += dt;

        const interval =
            stageType === 'cave' ? 0.8 : 0.55;

        if (this.musicTimer < interval) {
            return;
        }

        this.musicTimer -= interval;

        const note =

            melody[
                this.musicIndex % melody.length
            ];

        this.note(
            note,
            interval * 0.9,
            0.04,
            'sine'
        );

        // 낮은 음을 함께 연주
        if (this.musicIndex % 4 === 0) {

            this.note(
                note - 12,
                interval * 1.5,
                0.035,
                'triangle'
            );
        }

        this.musicIndex++;
    }


    // 6. 스테이지 음악 초기화
    resetMusic() {

        this.musicTimer = 0;

        this.musicIndex = 0;
    }


    // 7. 음소거
    toggleMute() {

        this.muted = !this.muted;

        if (this.master) {

            this.master.gain.value =
                this.muted ? 0 : 0.5;
        }

        return this.muted;
    }
}