// 게임 상태 종류
export const GamePhase = Object.freeze({

    WAITING_FOR_BRIDGE: "waiting_for_bridge",

    BRIDGE_CREATED: "bridge_created",

    CLEARED: "cleared"
});


// 게임 상태 관리 클래스
export class GameState {

    constructor() {

        this.stage = 1;

        this.phase =
            GamePhase.WAITING_FOR_BRIDGE;

        this.attempts = 0;
    }

    // 그림 제출 횟수 증가
    recordAttempt() {

        this.attempts++;
    }

    // 다리 생성 여부 변경
    markBridgeCreated() {

        if (
            this.phase ===
            GamePhase.WAITING_FOR_BRIDGE
        ) {

            this.phase =
                GamePhase.BRIDGE_CREATED;
        }
    }

    // 다리 생성 여부 확인
    hasBridge() {

        return (
            this.phase ===
                GamePhase.BRIDGE_CREATED ||

            this.phase ===
                GamePhase.CLEARED
        );
    }

    // 게임 클리어 여부 확인
    isCleared() {

        return this.phase ===
            GamePhase.CLEARED;
    }

    // 목표 지점 도착 판정
    checkGoal(player, goal) {

        // 다리를 생성하지 않았다면
        // 클리어할 수 없음
        if (
            this.phase !==
            GamePhase.BRIDGE_CREATED
        ) {
            return false;
        }

        const dx =
            player.position.x - goal.position.x;

        const dz =
            player.position.z - goal.position.z;

        const distance = Math.hypot(
            dx, dz
        );

        // 목표 지점 반경 0.8 이내 접근
        if (distance <= 0.8) {

            this.phase = GamePhase.CLEARED;

            return true;
        }

        return false;
    }
}