import { actions, LISTENING_SIDE } from "../../utils/constants";

const initialState = {
  volumeLeft: null,
  volumeRight: null,
  modeLeft: [],
  modeRight: [],
  device_side: null,
  currentVolume: null,
  start: false,
  volumeDecrease: false,
  volumeIncrease: false,
  tapSide: null,
  deviceSerialNumber: false,
};

const deviceQcReducer = (state = initialState, action) => {
  console.log("first", state.deviceSerialNumber, action.deviceSerialNumber);
  switch (action.type) {
    case actions.SET_DEVICE_SIDE:
      return {
        ...state,
        device_side: action.device_side,
      };

    case actions.SET_BTE_VOLUME:
      return {
        ...state,
        volumeLeft:
          action.device_side === LISTENING_SIDE.LEFT
            ? action.volume
            : state.volumeLeft,
        volumeRight:
          action.device_side === LISTENING_SIDE.RIGHT
            ? action.volume
            : state.volumeRight,
        volumeIncrease:
          state.currentVolume > action.volume ? true : state.volumeIncrease,
        volumeDecrease:
          state.currentVolume < action.volume ? true : state.volumeDecrease,
        currentVolume: action.volume,
      };

    case actions.SET_BTE_MODE:
      return {
        ...state,
        modeLeft:
          state.device_side === LISTENING_SIDE.LEFT
            ? [
                ...new Set(
                  [...state.modeLeft, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeLeft,
        modeRight:
          state.device_side === LISTENING_SIDE.RIGHT
            ? [
                ...new Set(
                  [...state.modeRight, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeRight,
      };
    case actions.SET_BTE_CURRENT_VOLUME:
      return {
        ...state,
        currentVolume: action.currentVolume,
        start: true,
        device_side: action.device_side,
      };
    case actions.RESET_DEVICE_DATA_STORE:
      return {
        ...initialState,
      };

    // ---------- RIC VOLUME ----------
    case actions.SET_VOLUME_LEVEL:
      console.log(
        " state.currentVolume > action.volume ",
        state.currentVolume !== action.volume,
        state.currentVolume > action.volume,
        state.currentVolume,
        action.volume,
      );
      return {
        ...state,
        volumeLeft:
          action.side === LISTENING_SIDE.LEFT
            ? action.volume
            : state.volumeLeft,
        volumeRight:
          action.side === LISTENING_SIDE.RIGHT
            ? action.volume
            : state.volumeRight,
        volumeIncrease:
          state.currentVolume == 0
            ? false
            : state.currentVolume !== action.volume
              ? true
              : state.volumeIncrease,
        volumeDecrease:
          state.currentVolume == 0
            ? false
            : state.currentVolume < action.volume
              ? true
              : state.volumeDecrease,
        currentVolume: action.volume,
      };

    case actions.SET_RIC8_CURRENT_VOLUME:
      return {
        ...state,
        currentVolume: action.volume,
        start: true,
        device_side: action.device_side,
      };
    case actions.SET_RIC8_VOLUME:
      return {
        ...state,
        volumeLeft:
          action.device_side === LISTENING_SIDE.LEFT
            ? action.volume
            : state.volumeLeft,
        volumeRight:
          action.device_side === LISTENING_SIDE.RIGHT
            ? action.volume
            : state.volumeRight,
        volumeIncrease:
          state.currentVolume < action.volume ? true : state.volumeIncrease,
        volumeDecrease:
          state.currentVolume > action.volume ? true : state.volumeDecrease,
        currentVolume: action.volume,
        modeLeft:
          state.device_side === LISTENING_SIDE.LEFT
            ? [...new Set([...state.modeLeft, action.mode])]
            : state.modeLeft,
        modeRight:
          state.device_side === LISTENING_SIDE.RIGHT
            ? [...new Set([...state.modeRight, action.mode])]
            : state.modeRight,
      };

    case actions.SET_ITE_OPTIMA_CURRENT_VOLUME:
      return {
        ...state,
        currentVolume: action.volume,
        start: true,
        device_side: action.device_side,
        modeLeft:
          action.device_side === LISTENING_SIDE.LEFT
            ? [
                ...new Set(
                  [...state.modeLeft, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeLeft,
        modeRight:
          action.device_side === LISTENING_SIDE.RIGHT
            ? [
                ...new Set(
                  [...state.modeRight, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeRight,
      };

    case actions.SET_ITE_OPTIMA_VOLUME:
      console.log("SET_ITE_OPTIMA_VOLUME", {
        currentVolume: state.currentVolume,
        actionVolume: action.volume,
      });

      return {
        ...state,
        volumeLeft:
          action.device_side === LISTENING_SIDE.LEFT
            ? action.volume
            : state.volumeLeft,
        volumeRight:
          action.device_side === LISTENING_SIDE.RIGHT
            ? action.volume
            : state.volumeRight,
        volumeIncrease:
          state.currentVolume < action.volume ? true : state.volumeIncrease,
        volumeDecrease:
          state.currentVolume > action.volume ? true : state.volumeDecrease,
        currentVolume: action.volume,
        modeLeft:
          state.device_side === LISTENING_SIDE.LEFT
            ? [...new Set([...state.modeLeft, action.mode])]
            : state.modeLeft,
        modeRight:
          state.device_side === LISTENING_SIDE.RIGHT
            ? [...new Set([...state.modeRight, action.mode])]
            : state.modeRight,
      };

    case actions.SET_ITE_PRIME_CURRENT_VOLUME:
      return {
        ...state,
        currentVolume: action.volume,
        start: true,
        // device_side: action.device_side,
      };

    case actions.SET_ITE_PRIME_VOLUME:
      return {
        ...state,
        volumeIncrease:
          state.currentVolume < action.volume ||
          state.currentVolume > action.volume
            ? true
            : state.volumeIncrease,
        volumeDecrease:
          state.currentVolume < action.volume ||
          state.currentVolume > action.volume
            ? true
            : state.volumeDecrease,
        currentVolume: action.volume,
      };

    case actions.SET_ITE_PRIME_MODE:
      return {
        ...state,
        modeLeft:
          action.device_side === LISTENING_SIDE.LEFT
            ? [
                ...new Set(
                  [...state.modeLeft, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeLeft,
        modeRight:
          action.device_side === LISTENING_SIDE.RIGHT
            ? [
                ...new Set(
                  [...state.modeRight, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeRight,
      };

    case actions.SET_HEAR_NU_PRO_CURRENT_VOLUME:
      return {
        ...state,
        currentVolume: action.volume,
        start: true,
      };
    case actions.SET_HEAR_NU_PRO_VOLUME:
      console.log(
        " state.currentVolume > action.volume ",
        state.currentVolume !== action.volume,
        state.currentVolume > action.volume,
        state.currentVolume,
        action.volume,
      );
      return {
        ...state,
        volumeLeft:
          action.side === LISTENING_SIDE.LEFT
            ? action.volume
            : state.volumeLeft,
        volumeRight:
          action.side === LISTENING_SIDE.RIGHT
            ? action.volume
            : state.volumeRight,
        volumeIncrease:
          state.currentVolume > action.volume ? true : state.volumeIncrease,
        volumeDecrease:
          state.currentVolume < action.volume ? true : state.volumeDecrease,
        currentVolume: action.volume,
      };

    case actions.SET_HEAR_NU_PRO_MODE:
      return {
        ...state,
        modeLeft:
          action.device_side === LISTENING_SIDE.LEFT
            ? [
                ...new Set(
                  [...state.modeLeft, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeLeft,
        modeRight:
          action.device_side === LISTENING_SIDE.RIGHT
            ? [
                ...new Set(
                  [...state.modeRight, action.mode].filter(
                    (v) => v !== undefined,
                  ),
                ),
              ]
            : state.modeRight,
      };

    case actions.SET_HEAR_NU_OSSEA_CURRENT_VOLUME:
      return {
        ...state,
        currentVolume: action.volume,
        start: true,
      };
    case actions.SET_HEAR_NU_OSSEA_VOLUME:
      console.log("Volume comparison:", state.currentVolume, action.volume);

      return {
        ...state,

        volumeLeft:
          action.side === LISTENING_SIDE.LEFT
            ? action.volume
            : state.volumeLeft,

        volumeRight:
          action.side === LISTENING_SIDE.RIGHT
            ? action.volume
            : state.volumeRight,

        // Higher numeric value means volume increased
        volumeIncrease:
          state.currentVolume < action.volume ? true : state.volumeIncrease,

        // Lower numeric value means volume decreased
        volumeDecrease:
          state.currentVolume > action.volume ? true : state.volumeDecrease,

        currentVolume: action.volume,
      };

    case actions.SET_HEAR_NU_OSSEA_MODE:
      return {
        ...state,

        modeLeft:
          action.device_side === LISTENING_SIDE.LEFT ||
          action.device_side === LISTENING_SIDE.RIGHT
            ? action.isChecked
              ? [
                  ...new Set(
                    [...state.modeLeft, action.mode].filter(
                      (v) => v !== undefined,
                    ),
                  ),
                ]
              : state.modeLeft.filter((v) => v !== action.mode)
            : state.modeLeft,

        modeRight:
          action.device_side === LISTENING_SIDE.LEFT ||
          action.device_side === LISTENING_SIDE.RIGHT
            ? action.isChecked
              ? [
                  ...new Set(
                    [...state.modeRight, action.mode].filter(
                      (v) => v !== undefined,
                    ),
                  ),
                ]
              : state.modeRight.filter((v) => v !== action.mode)
            : state.modeRight,
      };

    case actions.SET_SAFE_BUDS_TAP:
      return {
        ...state,
        modeLeft:
          action.tapSide === LISTENING_SIDE.LEFT
            ? [...new Set([...state.modeLeft, action.mode])]
            : state.modeLeft,
        modeRight:
          action.tapSide === LISTENING_SIDE.RIGHT
            ? [...new Set([...state.modeRight, action.mode])]
            : state.modeRight,
      };

    case actions.SET_SAFE_BUDS_CURRENT_VOLUME:
      return {
        ...state,
        currentVolume: action.currentVolume,
      };

    case actions.SET_DEVICE_SERIAL_NUMBER:
      return {
        ...state,
        deviceSerialNumber:
          action.rightResponse == "3c 73 6e 3d 00 00 00 00 00 00 00 00 3e" &&
          action.leftResponse == "3c 73 6e 3d 00 00 00 00 00 00 00 00 3e"
            ? true
            : false,
      };

    case actions.FETCH_VOLUME_HEAR_NU_PRO:
      return {
        ...state,
        volumeIncrease:
          state.currentVolume !== action.volume ? true : state.volumeIncrease,
        volumeIncrease:
          state.currentVolume !== action.volume ? true : state.volumeIncrease,
      };
    case actions.FETCH_VOLUME_SAFE_BUDS:
      return {
        ...state,
        volumeIncrease:
          state.currentVolume !== action.volume ? true : state.volumeIncrease,
      };
    default:
      return state;
  }
};

export default deviceQcReducer;
