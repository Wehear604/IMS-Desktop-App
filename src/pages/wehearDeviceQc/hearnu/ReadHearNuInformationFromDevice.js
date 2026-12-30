import {
  DEVICE_INFORMATION_CHARACTERISTICS,
  DEVICE_INFORMATION_SERVICE,
  DEVICES,
} from "../../../utils/constants";

const hearNuInformationQueue = [];
let isProcessingHearNuInformation = false;

const processHearNuQueue = async () => {
  if (isProcessingHearNuInformation || hearNuInformationQueue.length === 0) {
    return;
  }

  isProcessingHearNuInformation = true;
  const { deviceObj, resolve, reject } = hearNuInformationQueue.shift();
  try {
    const device = deviceObj.device?.device || deviceObj.device || deviceObj;

    if (!device?.gatt) {
      throw new Error("No valid Bluetooth device found!");
    }

    const deviceType = DEVICES.HEAR_NU_OSSEA;
    const serviceUuid = DEVICE_INFORMATION_SERVICE[deviceType];
    const characteristicUuid = DEVICE_INFORMATION_CHARACTERISTICS[deviceType];

    if (!serviceUuid || !characteristicUuid) {
      throw new Error("HearNu OSSEA version BLE UUIDs are not configured.");
    }

    const service = await device.gatt.getPrimaryService(serviceUuid);
    const characteristic = await service.getCharacteristic(characteristicUuid);
    if (!characteristic.properties.read) {
      throw new Error("HearNu OSSEA firmware characteristic is not readable.");
    }

    const value = await characteristic.readValue();
    console.log("Firmware value", value);
    resolve(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
  } catch (error) {
    console.error("Error reading data from HearNu device:", error);
    reject(error);
  } finally {
    isProcessingHearNuInformation = false;
    processHearNuQueue();
  }
};

const ReadHearNuInformationFromDevice = (side, deviceObj) => {
  return new Promise((resolve, reject) => {
    hearNuInformationQueue.push({ deviceObj, resolve, reject });
    processHearNuQueue();
  });
};

export default ReadHearNuInformationFromDevice;
