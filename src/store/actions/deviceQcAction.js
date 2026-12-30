import ReadITEDataFromDevice from "../../pages/wehearDeviceQc/ite/ReadITEDataFromDevice";
import ReadITEPrimeDataFromDevice from "../../pages/wehearDeviceQc/ite/ReadITEPrimeDataFromDevice";
import ReadHearNuDataFromDevice from "../../pages/wehearDeviceQc/hearnu/ReadHearNuDataFromDevice";
import ReadRicDataFromDevice from "../../pages/wehearDeviceQc/ric/ReadRicDataToDevice";
import WriteRicDataToDevice from "../../pages/wehearDeviceQc/ric/WriteRicDataToDevice";
import Read from "../../pages/wehearDeviceQc/safebuds/Read";
import ReadBLEName from "../../pages/wehearDeviceQc/safebuds/ReadBLEName";
import ReadVersion from "../../pages/wehearDeviceQc/safebuds/ReadVersion";
import Write from "../../pages/wehearDeviceQc/safebuds/Write";
import WriteBleName from "../../pages/wehearDeviceQc/safebuds/WriteBleName";
import WriteVersion from "../../pages/wehearDeviceQc/safebuds/WriteVersion";
import { BLE_STORE, interpolateValue } from "../../utils/bleStore";
import {
  actions,
  DEVICES,
  EQ_LEVEL,
  ITE_MODE,
  ITE_MODE_COMMANDS,
  LISTENING_SIDE,
  MODES,
  VOLUME_COMMANDS_REVERSE,
} from "../../utils/constants";
import { DeviceVersionAction } from "./deviceDataAction";
import WriteITEDataToDevice from "../../pages/wehearDeviceQc/ite/WriteITEDataToDevice";

const HEARNU_VOLUME_MAP = {
  0x0000: 0,
  0x007a: 1,
  0x0226: 2,
  0x0503: 3,
  0x08f4: 4,
  0x0df8: 5,
  0x142d: 6,
  0x1b76: 7,
  0x23f0: 8,
  0x2d7e: 9,
  0x383d: 10,
  0x440f: 11,
  0x50f4: 12,
  0x5f0b: 13,
  0x6e35: 14,
  0x7e72: 15,
};

const gattLock = (() => {
  let busy = false;
  return async (fn) => {
    while (busy) await new Promise((r) => setTimeout(r, 20));
    busy = true;
    try {
      return await fn();
    } finally {
      busy = false;
    }
  };
})();

export const BteDeviceVolume = (side) => {
  return async (dispatch) => {
    try {
      const volume = await gattLock(() => BLE_STORE.writeFun.readData());
      dispatch({
        type: actions.SET_BTE_VOLUME,
        volume: volume?.[1] ?? null,
      });
    } catch (err) {
      console.error("BteDeviceVolume read failed", err);
      dispatch({
        type: actions.SET_BTE_VOLUME,
        volume: null,
        side,
        error: err,
      });
    }
  };
};

export const BteDeviceCurrentVolume = (device_side) => {
  return async (dispatch) => {
    try {
      const currentVolume = await gattLock(() => BLE_STORE.writeFun.readData());
      dispatch({
        type: actions.SET_BTE_CURRENT_VOLUME,
        currentVolume: currentVolume?.[1] ?? null,
        device_side,
      });
    } catch (err) {
      console.error("BteDeviceCurrentVolume read failed", err);
      dispatch({
        type: actions.SET_BTE_CURRENT_VOLUME,
        currentVolume: null,
        device_side,
        error: err,
      });
    }
  };
};

export const BteDeviceMode = () => {
  return async (dispatch) => {
    try {
      const mode = await gattLock(() => BLE_STORE.writeFun.readData());
      console.log("object mode", mode[0]);
      dispatch({
        type: actions.SET_BTE_MODE,
        mode: mode[0] ?? null,
      });
    } catch (err) {
      console.error("BteDeviceMode read failed", err);
      dispatch({
        type: actions.SET_BTE_MODE,
        mode: null,
        error: err,
      });
    }
  };
};

export const RicDeviceCurrentVolume = (side) => {
  return async (dispatch) => {
    try {
      const command =
        side === LISTENING_SIDE.LEFT ? `82 02 01 00` : `82 02 02 00`;

      const response = await ReadRicDataFromDevice(
        command,
        side,
        side === LISTENING_SIDE.LEFT
          ? BLE_STORE.LeftdeviceObj
          : BLE_STORE.deviceObj,
      );

      if (response && response.startsWith("82 03")) {
        const responseParts = response.split(" ");
        const volumeHex = parseInt(responseParts[4], 16);
        const volumeLevel = Number(volumeHex);
        const normalizedVolume = 20 - volumeLevel;

        dispatch({
          type: actions.SET_BTE_CURRENT_VOLUME,
          currentVolume: normalizedVolume,
          device_side: side,
        });
      } else {
        console.warn("Invalid RIC current volume response:", response);
      }
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
      dispatch({
        type: actions.SET_BTE_CURRENT_VOLUME,
        currentVolume: 0,
        device_side: side,
        error: err,
      });
    }
  };
};

export const readRicVolumeLevel = (side, deviceObj, onSuccess = () => {}) => {
  return async (dispatch) => {
    try {
      const command =
        side === LISTENING_SIDE.LEFT ? `82 02 01 00` : `82 02 02 00`;

      const response = await ReadRicDataFromDevice(command, side, deviceObj);
      console.log("this is volume response", response);

      if (response && response.startsWith("82 03")) {
        const responseParts = response.split(" ");
        const volumeHex = parseInt(responseParts[4], 16);
        console.log("this is volume hex", volumeHex);
        const volumeLevel = Number(volumeHex);
        console.log("this is volume", volumeLevel);

        const normalizedVolume = 20 - volumeLevel;

        dispatch({
          type: actions.SET_VOLUME_LEVEL,
          side,
          volume: normalizedVolume,
        });
        onSuccess();
      } else {
        // retry
        dispatch(readRicVolumeLevel(side, deviceObj, onSuccess));
      }
    } catch (error) {
      console.error("readRicVolumeLevel error:", error);
      dispatch({
        type: actions.SET_VOLUME_LEVEL,
        side,
        volume: 15,
      });
    }
  };
};

export const readEqualizer = (side, deviceObj, onSuccess = () => {}) => {
  return async (dispatch, getState) => {
    try {
      const modeHex = (1).toString(16).padStart(2, "0").toUpperCase();
      console.log("first modeHex", modeHex);
      const command =
        side === LISTENING_SIDE.RIGHT
          ? `8A 02 02 ${modeHex}`
          : `8A 02 01 ${modeHex}`;

      const response = await ReadRicDataFromDevice(
        command,
        side,
        side === LISTENING_SIDE.LEFT
          ? BLE_STORE.LeftdeviceObj
          : BLE_STORE.deviceObj,
      );

      if (
        response &&
        (response.startsWith("8a 0a") || response.startsWith("8a 12"))
      ) {
        const responseParts = response.split(" ");
        console.log("responseParts", responseParts);

        const responseSide =
          responseParts[2] === "01"
            ? LISTENING_SIDE.LEFT
            : LISTENING_SIDE.RIGHT;
        const responseMode = parseInt(responseParts[3], 16);

        if (responseSide === side && responseMode === 1) {
          const eqValues = responseParts
            .slice(4, responseParts.length)
            .map((value) => {
              switch (value) {
                case "01":
                  return -1;

                case "02":
                  return -2;

                case "03":
                  return -3;

                case "04":
                  return -4;

                case "05":
                  return -5;

                case "06":
                  return -6;

                case "07":
                  return -7;

                case "08":
                  return -8;

                case "09":
                  return -9;

                case "0a":
                  return -10;

                case "0b":
                  return -11;

                case "0c":
                  return -12;

                case "0d":
                  return -13;

                case "0e":
                  return -14;

                case "0f":
                  return -15;

                case "10":
                  return -16;

                case "11":
                  return -17;

                case "12":
                  return -18;

                case "13":
                  return -19;

                case "14":
                  return -20;

                case "15":
                  return -21;

                default:
                  return 0;
              }
            });
          console.log("eqValues eqValues", eqValues);
          dispatch({
            type: actions.SET_EQUALIZER,
            side,
            eqValues,
          });
          dispatch(
            changeRicMode(0, LISTENING_SIDE.LEFT, BLE_STORE.LeftdeviceObj),
          );
          return true;
        }
      } else {
        dispatch(readEqualizer(side, deviceObj, onSuccess));
        console.log(
          `Invalid response from ${side} device for the EQ:`,
          response,
        );
      }
      return true;
    } catch (error) {
      dispatch(readEqualizer(side, deviceObj, onSuccess));
      console.error(`Error reading EQ values from ${side} device:`, error);
    }
  };
};
// ---------- RIC MODE ----------
export const readRicMode = (side, deviceObj, onSuccess = () => {}) => {
  return async (dispatch) => {
    try {
      const command =
        side === LISTENING_SIDE.RIGHT ? "84 02 02 00" : "84 02 01 00";

      const response = await ReadRicDataFromDevice(command, side, deviceObj);

      if (!response || !response.startsWith("84 03")) {
        console.warn(`Invalid mode response: ${response}`);
        return;
      }
      console.log("first mode response", response);
      const data = response.split(" ");
      const d1 = parseInt(data[4], 16);

      let mode;
      if (d1 === 1)
        mode = 0; // Quiet
      else if (d1 === 2)
        mode = 1; // Noise
      else if (d1 === 3)
        mode = 2; // Outdoor
      else {
        // dispatch(readRicMode(side, deviceObj));
        // console.error(`Unexpected mode value: ${d1}`);
        return (mode = 0);
      }
      console.log("object modeeeeeeeeeeeeee", mode);
      dispatch({
        type: actions.SET_BTE_MODE,
        mode,
      });
    } catch (error) {
      console.error("Error reading mode:", error);
    }
  };
};

import WriteSnToDevice from "../../components/bluetooth/WriteSereialNumberToRic";
import ReadRicSerialNumberToDevice from "../../pages/wehearDeviceQc/ric/ReadRicSerialNumberToDevice";
import ReadHearNuInformationFromDevice from "../../pages/wehearDeviceQc/hearnu/ReadHearNuInformationFromDevice";

const MAX_SN_LENGTH = 8; // ASSUMPTION from your friend's example (AHNRCOPS026W1006 -> AHNRCOPS). Confirm, or remove.

const parseSn = (text) => text?.match(/<sn=([^>]*)>/i)?.[1] ?? null;

export const writeDeviceSn = (SnValue, deviceSide, deviceObj) => {
  return async (dispatch, getState) => {
    try {
      const fullSn = String(SnValue ?? "").trim();

      if (!fullSn) {
        return {
          success: false,
          status: "invalid",
          message: "Serial number is empty",
        };
      }

      // only the last 8 characters go to the device
      const sideSuffix = deviceSide === "LEFT" ? "L" : "R";
      const snToWrite = `${sideSuffix}${fullSn.slice(-7)}`;

      // resolves only after the device replies
      const savedSn = await WriteSnToDevice(snToWrite, deviceSide, deviceObj);

      console.log("savedSn", savedSn);
      if (savedSn === "<st_sn=OK>") {
        return { success: true, status: "success", SnValue: snToWrite, fullSn };
      }

      return {
        success: false,
        status: "mismatch",
        savedSn,
        message: `Device replied "${savedSn}" when writing "${snToWrite}"`,
      };
    } catch (error) {
      console.error("Error writing serial number:", error);
      return { success: false, status: "error", message: error.message };
    }
  };
};

export const changeRightRicMode = (mode = 0, deviceSide, deviceObj) => {
  return async (dispatch, getState) => {
    try {
      let command = "";

      console.log("changeRicMode called", mode, deviceSide);

      if (deviceSide === LISTENING_SIDE.RIGHT) {
        if (mode === 0) command = "85 03 02 00 01";
        else if (mode === 1) command = "85 03 02 00 02";
        else if (mode === 2) command = "85 03 02 00 03";
      } else if (deviceSide === LISTENING_SIDE.LEFT) {
        if (mode === 0) command = "85 03 01 00 01";
        else if (mode === 1) command = "85 03 01 00 02";
        else if (mode === 2) command = "85 03 01 00 03";
      }

      await WriteRicDataToDevice(command, deviceSide, deviceObj);

      return true;
    } catch (error) {
      console.error("Error changing RIC mode:", error);
    }
  };
};

export const changeRicMode = (mode = 0, deviceSide, deviceObj) => {
  return async (dispatch, getState) => {
    try {
      let command = "";

      console.log("changeRicMode called", mode, deviceSide);

      if (deviceSide === LISTENING_SIDE.LEFT) {
        if (mode === 0) command = "85 03 01 00 01";
        else if (mode === 1) command = "85 03 01 00 02";
        else if (mode === 2) command = "85 03 01 00 03";
      }
      if (deviceSide === LISTENING_SIDE.LEFT) {
        await WriteRicDataToDevice(command, deviceSide, deviceObj);
      }
      await dispatch(
        changeRightRicMode(0, LISTENING_SIDE.RIGHT, BLE_STORE.deviceObj),
      );

      return true;
    } catch (error) {
      console.error("Error changing RIC mode:", error);
    }
  };
};

export const readRic8Volume = (side, currentVolume) => {
  return async (dispatch) => {
    try {
      const command = "0x06";
      const response = await ReadRicDataFromDevice(
        command,
        side,
        BLE_STORE.deviceObj,
      );
      const responseParts = response.trim().split(" ");
      console.log("first response", response);
      let eqData = [];
      for (let i = 0; i < 5; i++) {
        if (i == 0 || i == 2 || i == 3) {
          let data = parseInt(responseParts[i], 16) - parseInt(EQ_LEVEL[i], 16);
          let data1 =
            parseInt(responseParts[i + 1], 16) - parseInt(EQ_LEVEL[i + 1], 16);

          let twoDataObj = interpolateValue(data, data1);
          eqData.push(data);
          eqData.push(twoDataObj);
        } else {
          eqData.push(
            parseInt(responseParts[i], 16) - parseInt(EQ_LEVEL[i], 16),
          );
        }
      }

      let volume = VOLUME_COMMANDS_REVERSE[responseParts[5]];

      let mode = MODES[responseParts[6]];
      if (currentVolume) {
        dispatch({
          type: actions.SET_RIC8_CURRENT_VOLUME,
          volume,
          device_side: side,
        });
      } else {
        dispatch({
          type: actions.SET_RIC8_VOLUME,
          side,
          volume,
          mode,
        });
      }

      console.log("{ volume, mode ", volume, mode);
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};

export const getITEOptimaData = (side, currentVolume) => {
  return async (dispatch) => {
    const command = "AA 00 03";
    const response = await ReadITEDataFromDevice(
      command,
      side,
      BLE_STORE.deviceObj,
    );
    const responseParts = response.trim().split(" ");
    console.log("object response", response);
    let eqData = [];

    for (let i = 10; i < 15; i++) {
      if (i == 10 || i == 12 || i == 13) {
        let data = parseInt(responseParts[i], 16);
        let data1 = parseInt(responseParts[i + 1], 16);
        let twoDataObj = interpolateValue(data, data1);
        eqData.push(data);
        eqData.push(twoDataObj);
      } else {
        eqData.push(parseInt(responseParts[i], 16));
      }
    }

    let volume =
      side == LISTENING_SIDE.LEFT ? responseParts[8] : responseParts[9];

    let mode = ITE_MODE[responseParts[7]];

    // let batteryLevel =
    //   device?.device_side == LISTENING_SIDE.LEFT ? responseParts[5] : responseParts[6];

    // dispatch({
    //     type: actions.SET_ITE_OPTIMA_BATTERY,
    //     batteryLevel: parseInt(batteryLevel, 16),
    //     device_side: side
    // });
    console.log("object volume", volume, mode, responseParts);

    console.log("Mode byte:", responseParts[7]);
    console.log("Mapped mode:", mode);
    console.log("ITE_MODE:", ITE_MODE);

    console.log("Dispatch Data", {
      side,
      mode,
      volume,
      currentVolume,
    });
    if (currentVolume) {
      dispatch({
        type: actions.SET_ITE_OPTIMA_CURRENT_VOLUME,
        volume,
        device_side: side,
        mode,
      });
    } else {
      // dispatch({
      //   type: actions.SET_ITE_OPTIMA_VOLUME,
      //   side,
      //   volume,
      //   mode,
      // });
      dispatch({
        type: actions.SET_VOLUME_LEVEL,
        side,
        volume: volume,
      });
    }
  };
};

export const changeITEOptimaMode = (mode, side) => {
  return async () => {
    const command = ITE_MODE_COMMANDS[mode];

    await WriteITEDataToDevice(command, side, BLE_STORE.deviceObj);
  };
};

export const getITEPrimeMode = (side, deviceObj) => {
  return async (dispatch) => {
    const command = [0x02, 0x05, 0x00];
    const response = await ReadITEPrimeDataFromDevice(command, side, deviceObj);
    const mode = response[4];
    console.log("mode", mode);
    dispatch({
      type: actions.SET_ITE_PRIME_MODE,
      mode,
      device_side: side,
    });
    console.log("object ite mode", mode);
  };
};

export const getITEPrimeVolume = (side, volume) => {
  return async (dispatch, getState) => {
    const state = getState();
    const command = [0x02, 0x0d, 0x00];
    const response = await ReadITEPrimeDataFromDevice(
      command,
      side,
      BLE_STORE.deviceObj,
    );
    console.log("object ite volume", volume);
  };
};

export const getITEPrimeCurrentVolume = (side, volume) => {
  return (dispatch, getState) => {
    const state = getState();

    dispatch({
      type: !state.deviceQc.start
        ? actions.SET_ITE_PRIME_CURRENT_VOLUME
        : actions.SET_ITE_PRIME_VOLUME,
      volume,
      side,
      device_side: side,
    });

    console.log("ITE volume:", volume);
  };
};

export const getHearNuMode = (side, deviceObj) => {
  return async (dispatch) => {
    const command = [0x55, 0x05, 0x00, 0x00, 0x50];

    try {
      await new Promise((resolve) => setTimeout(resolve, 200));
      const response = await ReadHearNuDataFromDevice(command, side, deviceObj);

      console.log("HearNu mode response", response);

      const mode = response[0];

      dispatch({
        type: actions.SET_HEAR_NU_PRO_MODE,
        mode,
        device_side: side,
      });
    } catch (err) {
      console.error("getHearNuMode failed", err);
    }
  };
};

export const getHearNuVersion = (side, deviceObj) => {
  return async (dispatch) => {
    try {
      const version = await ReadHearNuInformationFromDevice(side, deviceObj);
      console.log("HearNu version response", version);
      // dispatch(DeviceVersionAction(version));
      return version;
    } catch (err) {
      console.error("getHearNuVersion failed", err);
      throw err;
    }
  };
};

export const getHearNuVolume = (side, deviceObj) => {
  return async (dispatch, getState) => {
    const command = [0xaa, 0x00, 0x03];
    try {
      const response = await ReadHearNuDataFromDevice(command, side, deviceObj);

      if (response && response.length >= 20 && response[0] === 0xff) {
        const leftVol = response[8];
        const rightVol = response[9];

        const volume = side === "left" || side === 1 ? leftVol : rightVol;

        dispatch({ type: actions.SET_HEAR_NU_PRO_VOLUME, side, volume });
      } else {
        console.warn("Invalid payload received for HearNU Volume", response);
      }
    } catch (err) {
      console.error("getHearNuVolume failed", err);
    }
  };
};

export const getHearNuCurrentVolume = (side, volume) => {
  return (dispatch, getState) => {
    dispatch({
      type: !getState().deviceQc.start
        ? actions.SET_HEAR_NU_PRO_CURRENT_VOLUME
        : actions.SET_HEAR_NU_PRO_VOLUME,
      volume,
      side,
      device_side: side,
    });
  };
};

export const resetHearNuTimer = (side, deviceObj) => {
  return async (dispatch) => {
    const command = [0xaa, 0x07, 0x01, 0x00, 0xac];

    try {
      await new Promise((resolve) => setTimeout(resolve, 200));
      const response = await ReadHearNuDataFromDevice(command, side, deviceObj);

      console.log("HearNu OSSEA mode response", response);
      return response;
    } catch (err) {
      console.error("getHearNuOssea failed", err);
      throw err;
    }
  };
};

export const getHearNuOsseaVersion = (side, deviceObj) => {
  return async (dispatch) => {
    try {
      await new Promise((resolve) => setTimeout(resolve, 200));
      const response = await ReadHearNuInformationFromDevice(side, deviceObj);

      console.log("HearNu OSSEA version response", response);
      return response;
    } catch (err) {
      console.error("getHearNuOssea failed", err);
      throw err;
    }
  };
};

export const getHearNuManualOsseaMode = (isChecked) => {
  console.log("first isCheckedddddddd", isChecked);
  return async (dispatch) => {
    try {
      let mode = 0;
      dispatch({
        type: actions.SET_HEAR_NU_OSSEA_MODE,
        isChecked,
        mode,
        device_side: LISTENING_SIDE.LEFT,
      });
    } catch (err) {
      console.error("getHearNuOssea failed", err);
    }
  };
};

export const getHearNuOsseaVolume = (side, deviceObj) => {
  return async (dispatch, getState) => {
    const isLeft = side === "left" || side === 1;
    const commandId = isLeft ? 0x06 : 0x03;

    // Header, CMD, GET, Payload Length, Checksum
    const command = [0xaa, commandId, 0x00, 0x00, (0xaa ^ commandId) & 0xff];

    try {
      const response = await ReadHearNuDataFromDevice(command, side, deviceObj);

      console.log("HearNu OSSEA volume response:", response);

      if (!response || response.length < 13) {
        console.warn("Invalid HearNU volume response length:", response);
        return;
      }

      // Error response starts with 0xFF.
      if (response[0] === 0xff) {
        console.error("HearNU device returned error:", Array.from(response));
        return;
      }

      // Validate response command ID.
      if (response[0] !== commandId) {
        console.warn("Unexpected HearNU response command:", response[0]);
        return;
      }

      // B6-B7 = DAC_VOLUME_GAIN (little-endian based on received bytes).
      const dacVolumeGain = response[7] | (response[8] << 8);

      const volume = HEARNU_VOLUME_MAP[dacVolumeGain];

      if (volume === undefined) {
        console.warn("Unknown DAC volume gain:", dacVolumeGain.toString(16));
        return;
      }

      console.log("HearNU volume:", {
        side,
        dacVolumeGain: `0x${dacVolumeGain.toString(16).padStart(4, "0")}`,
        volume,
      });

      dispatch({
        type: actions.SET_VOLUME_LEVEL,
        side,
        volume,
      });
    } catch (err) {
      console.error("getHearNuOSSEA Volume failed", err);
    }
  };
};

export const getHearNuOsseaCurrentVolume = (side, volume) => {
  return (dispatch, getState) => {
    dispatch({
      type: !getState().deviceQc.start
        ? actions.SET_HEAR_NU_OSSEA_CURRENT_VOLUME
        : actions.SET_HEAR_NU_OSSEA_VOLUME,
      volume,
      side,
      device_side: side,
    });
  };
};

export const SafeBudsDeviceName = ({ type }) => {
  return async (dispatch) => {
    try {
      const command = "0x20";

      const response = await Write(command, "both", BLE_STORE.deviceObj, type);

      console.log(`"response" : - ${type}`, response);
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};
export const SafeBudsBLEDeviceName = ({ type }) => {
  return async (dispatch) => {
    try {
      const command = "0x20";

      const response = await WriteBleName(
        command,
        "both",
        BLE_STORE.deviceObj,
        type,
      );

      console.log(`"response" : - ${type}`, response);
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};

export const SafeBudsTap = ({ type, deviceSide }) => {
  return async (dispatch, getState) => {
    try {
      const command = null;
      const response = await Read(
        command,
        deviceSide == LISTENING_SIDE.LEFT ? "Left" : "Right",
        BLE_STORE.deviceObj,
        type,
        dispatch,
        getState,
      );

      console.log("response1", response);
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};

export const SafeBudsVersionRead = ({
  type,
  isVersionRead = true,
  latestVersion = "",
}) => {
  return async (dispatch) => {
    try {
      const command = 0x60;
      const response = await ReadVersion(
        command,
        "both",
        BLE_STORE.deviceObj,
        type,
        dispatch,
      );
      console.log("version response", latestVersion);
      if (isVersionRead) {
        dispatch(
          SafeBudsVersionUpdate({ type: "ble", currentVersion: latestVersion }),
        );
      } else {
        dispatch(DeviceVersionAction(response, latestVersion));
      }
      return response;
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};
export const SafeBudsBleRead = (payload = {}) => {
  return async (dispatch) => {
    try {
      const command = 0x21;
      const response = await ReadBLEName(
        command,
        "both",
        BLE_STORE.deviceObj,
        dispatch,
      );
      console.log("version response", response);

      return response;
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};

export const ChangeButtonSide = (device_side) => {
  return { type: actions.SET_DEVICE_SIDE, device_side };
};

export const SafebudsDeviceCurrentVolume = () => {
  return async (dispatch) => {
    const data = await window.electronAPI.getVolume();
    console.log("W", data);
    try {
      dispatch({
        type: actions.SET_SAFE_BUDS_CURRENT_VOLUME,
        currentVolume: data.volume,
      });
    } catch (err) {
      console.error("BteDeviceCurrentVolume read failed", err);
    }
  };
};
export const FetchVolumeSafebudsDevice = (device_type) => {
  return async (dispatch) => {
    const data = await window.electronAPI.getVolume();
    console.log("System volume data:", data);
    try {
      dispatch({
        type:
          device_type === DEVICES.HEAR_NU_PRO
            ? actions.SET_HEAR_NU_PRO_VOLUME
            : device_type === DEVICES.ITE_OPTIMA
              ? actions.SET_ITE_OPTIMA_VOLUME
              : actions.FETCH_VOLUME_SAFE_BUDS,
        volume: data.volume,
      });
    } catch (err) {
      console.error("BteDeviceCurrentVolume read failed", err);
    }
  };
};

export const SafebudsDeviceAudioCheck = () => {
  return async (dispatch) => {
    try {
      dispatch({
        type: actions.FETCH_ISMIC_SAFE_BUDS,
        isMic: true,
      });
    } catch (err) {
      console.error("BteDeviceCurrentVolume read failed", err);
    }
  };
};

export const SafebudsDeviceQCResultCheck = (result, device_side) => {
  return async (dispatch) => {
    console.log("firstresult", result);
    try {
      dispatch({
        type: actions.SET_QC_TEST_RESULT,
        result,
        device_side,
      });
    } catch (err) {
      console.error("BteDeviceCurrentVolume read failed", err);
    }
  };
};

export const SafeBudsVersionUpdate = ({ type, currentVersion }) => {
  return async (dispatch) => {
    try {
      const command = "0x60";

      const response = await WriteVersion(
        command,
        "both",
        BLE_STORE.deviceObj,
        type,
        currentVersion,
      );

      console.log("response3", response);

      dispatch(DeviceVersionAction(response, currentVersion));

      dispatch(SafeBudsDeviceName({ type: "NameChange" }));
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};

export const AllDeviceAudioCheck = (isMic) => {
  console.log("first isMic", isMic);
  return async (dispatch) => {
    try {
      dispatch({
        type: actions.FETCH_ISMIC_SAFE_BUDS,
        isMic: isMic,
      });
    } catch (err) {
      console.error("read failed", err);
    }
  };
};

export const readRicSerialNumber = (side) => {
  return async (dispatch) => {
    try {
      let command = "3C 52 44 5F 53 4E 3E";
      let rightResponse = await ReadRicSerialNumberToDevice(
        command,
        side,
        BLE_STORE.deviceObj,
      );

      await new Promise((resolve) => setTimeout(resolve, 1000));

      let leftResponse = await ReadRicSerialNumberToDevice(
        command,
        side,
        BLE_STORE.LeftdeviceObj,
      );

      console.log("first response", leftResponse);

      if (rightResponse && leftResponse) {
        dispatch({
          type: actions.SET_DEVICE_SERIAL_NUMBER,
          rightResponse: rightResponse,
          leftResponse: leftResponse,
        });
      }

      return response;
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};

export const readRic8SerialNumber = (side) => {
  return async (dispatch) => {
    try {
      let command = "3C 52 44 5F 53 4E 3E";
      console.log("first side", side);
      if (side === LISTENING_SIDE.RIGHT) {
        let rightResponse = await ReadRicSerialNumberToDevice(
          command,
          side,
          BLE_STORE.deviceObj,
        );
        console.log("rightResponse", rightResponse);
        if (rightResponse) {
          dispatch({
            type: actions.SET_DEVICE_SERIAL_NUMBER,
            leftResponse: "3c 73 6e 3d 00 00 00 00 00 00 00 00 3e",
            rightResponse: "3c 73 6e 3d 00 00 00 00 00 00 00 00 3e",
          });
        }

        return rightResponse;
      } else {
        let leftResponse = await ReadRicSerialNumberToDevice(
          command,
          side,
          BLE_STORE.deviceObj,
        );
        console.log("leftResponse", leftResponse);
        if (leftResponse) {
          dispatch({
            type: actions.SET_DEVICE_SERIAL_NUMBER,
            leftResponse: "3c 73 6e 3d 00 00 00 00 00 00 00 00 3e",
            rightResponse: "3c 73 6e 3d 00 00 00 00 00 00 00 00 3e",
          });
        }
        return leftResponse;
      }
    } catch (err) {
      console.error("RicDeviceCurrentVolume read failed", err);
    }
  };
};
