import React, { useCallback, useEffect, useRef, useState } from "react";
import bluetoothIcon from "../../assets/images/bluetoothIcon.svg";
import {
  DEVICES_NAME,
  LISTENING_SIDE,
  SNACK_BAR_VARIETNS,
} from "../../utils/constants";
import { useDispatch, useSelector } from "react-redux";
import { findObjectKeyByValue } from "../../utils/main";
import {
  Box,
  Button,
  ButtonGroup,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Typography,
} from "@mui/material";
import AudioCheckSafeBudsUi from "./SafebudsUi/AudioCheckSafeBudsUi";
import CustomDialog from "../../components/layouts/common/CustomDialog";
import { closeModal, openModal } from "../../store/actions/modalAction";
import {
  CloseDeviceDataStore,
  DeviceClassicMacAction,
  DeviceStoreAction,
  resetDeviceDataStore,
} from "../../store/actions/deviceDataAction";
import StepCard from "../../components/StepCard";
import {
  ChangeButtonSide,
  getHearNuMode,
  getHearNuOsseaVolume,
  getHearNuOsseaVersion,
  resetHearNuTimer,
  getHearNuVolume,
  getITEPrimeMode,
  getITEPrimeVolume,
} from "../../store/actions/deviceQcAction";
import { BLE_STORE } from "../../utils/bleStore";
import SafeBudsBodyCheck from "./SafebudsUi/SafeBudsBodyCheck";
import MicCheckUiSafeBudsUi from "./SafebudsUi/MicCheckUiSafeBudsUi";
import { callSnackBar } from "../../store/actions/snackbarAction";
import MessageDilog from "../../components/texts/MessageDilog";
import { createDeviceQcApi } from "../../apis/deviceQc.api";
import { callApiAction } from "../../store/actions/commonAction";
import ButtonComponentsUi from "../../components/button/ButtonComponentsUi";

const REQUIRED_HEARNU_OSSEA_VERSION = "2.1.3.2";

const HearNuOsseaDeviceTesting = ({ isUpdate }) => {
  const { device, deviceQc, deviceDataStore } = useSelector((state) => state);
  const [isPlaying, setIsPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [isDeviceReady, setIsDeviceReady] = useState(false);
  const [isVersionMismatchDialogOpen, setIsVersionMismatchDialogOpen] =
    useState(false);
  const [detectedFirmwareVersion, setDetectedFirmwareVersion] = useState("");
  const audioRef = useRef(null);
  const dispatch = useDispatch();
  const [fields, setFields] = useState({
    body1: false,
    body2: false,
    charging: false,
  });
  const steps = ["Bluetooth Mode", "Hearing Aid Mode"];
  const deviceTitle = DEVICES_NAME[device?.device_type] ?? "Unknown device";
  const sideLabel =
    findObjectKeyByValue(device?.device_side, LISTENING_SIDE) ?? "";

  useEffect(() => {
    setIsPlaying(Boolean(device?.is_Audio_play));
  }, [device?.is_Audio_play]);

  useEffect(() => {
    dispatch(ChangeButtonSide(LISTENING_SIDE.LEFT));
  }, [dispatch]);

  const volumeIncreasecheck =
    device?.device_side === LISTENING_SIDE.LEFT
      ? deviceDataStore.left.volume.volumeIncrease
      : deviceDataStore.right.volume.volumeIncrease;
  const volumeDecreasecheck =
    device?.device_side === LISTENING_SIDE.LEFT
      ? deviceDataStore.left.volume.volumeDecrease
      : deviceDataStore.right.volume.volumeDecrease;

  useEffect(() => {
    if (
      deviceDataStore.right.volume.volumeIncrease &&
      deviceDataStore.right.volume.volumeDecrease
    ) {
      dispatch(ChangeButtonSide(LISTENING_SIDE.LEFT));
    } else if (
      deviceDataStore.left.volume.volumeIncrease &&
      deviceDataStore.left.volume.volumeDecrease
    ) {
      dispatch(ChangeButtonSide(LISTENING_SIDE.RIGHT));
    }
  }, [
    deviceDataStore.right.volume.volumeIncrease &&
      deviceDataStore.right.volume.volumeDecrease,
    deviceDataStore.left.volume.volumeIncrease &&
      deviceDataStore.left.volume.volumeDecrease,
  ]);

  const handleNext = (e) => {
    e.preventDefault();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setStep(step + 1);
  };
  const modecheck = (number) => {
    return (
      Array.isArray(deviceQc.modeLeft) && deviceQc.modeLeft.includes(number)
    );
  };

  useEffect(() => {
    if (step !== 0 || !isDeviceReady) return;

    const interval = setInterval(() => {
      const side =
        device?.device_side === LISTENING_SIDE.RIGHT
          ? LISTENING_SIDE.RIGHT
          : LISTENING_SIDE.LEFT;

      const sideData =
        side === LISTENING_SIDE.LEFT
          ? deviceDataStore.left.volume
          : deviceDataStore.right.volume;

      if (sideData.volumeIncrease && sideData.volumeDecrease) {
        return;
      }

      dispatch(getHearNuOsseaVolume(side, BLE_STORE.deviceObj));
    }, 2000);

    return () => clearInterval(interval);
  }, [
    step,
    isDeviceReady,
    device?.device_side,
    deviceDataStore.left.volume,
    deviceDataStore.right.volume,
    dispatch,
  ]);

  const Submit = useCallback(
    (e) => {
      e.preventDefault();
      if (
        device?.device_type &&
        device?.device_side &&
        deviceQc?.modeLeft &&
        (deviceQc?.volumeIncrease || deviceQc?.volumeDecrease) &&
        fields.body1 &&
        fields.body2 &&
        fields.charging &&
        device?.is_Audio_play &&
        device?.mac
      ) {
        dispatch(
          DeviceStoreAction(
            device?.device_type,
            LISTENING_SIDE.LEFT,
            deviceQc.modeLeft,
            {
              volumeIncrease: deviceQc?.volumeIncrease || true,
              volumeDecrease: deviceQc?.volumeDecrease || true,
            },
            {
              body1: fields.body1,
              body2: fields.body2,
            },
            fields.charging,
            device?.is_Audio_play,
            device?.mac,
            device.isMic,
          ),
        );
        dispatch(
          DeviceStoreAction(
            device?.device_type,
            LISTENING_SIDE.RIGHT,
            deviceQc.modeLeft,
            {
              volumeIncrease: deviceQc?.volumeIncrease || true,
              volumeDecrease: deviceQc?.volumeDecrease || true,
            },
            {
              body1: fields.body1,
              body2: fields.body2,
            },
            fields.charging,
            device?.is_Audio_play,
            device?.mac,
            device.isMic,
          ),
        );
        dispatch(closeModal("deviceAudioMicCheck"));
        // BLE_STORE.BTEdisconnect = true;
        dispatch(resetDeviceDataStore(false));
      } else {
        dispatch(
          callSnackBar(
            `Please complete all steps ${sideLabel} before finishing the QC.`,
            SNACK_BAR_VARIETNS.error,
          ),
        );
      }
    },
    [dispatch, device, deviceQc, fields],
  );
  const isStepValid = () => {
    if (step === 0) {
      return volumeIncreasecheck && volumeDecreasecheck;
    }
    return true;
  };

  const disableNext = () => {
    if (step === 0) {
      return !isStepValid();
    } else if (step === 1) {
      return !(
        device?.device_type &&
        device?.device_side &&
        // deviceQc?.modeLeft &&
        (deviceQc?.volumeIncrease || deviceQc?.volumeDecrease) &&
        fields.body1 &&
        fields.body2 &&
        fields.charging &&
        device?.is_Audio_play &&
        device?.mac &&
        device.isMic
      );
    }
    return false;
  };
  console.log(device, "step");
  const data = {
    left: {
      device_type: device?.device_type,
      mode: deviceQc.modeLeft,
      volume: {
        volumeIncrease: deviceQc.volumeIncrease,
        volumeDecrease: deviceQc.volumeIncrease,
      },
      body: {
        body1: fields.body1,
        body2: fields.body2,
      },
      charging: fields.charging,
      audio: device?.is_Audio_play,
      mac: device?.mac,
      result: false,
      mic: device?.isMic,
    },
    right: {
      device_type: device?.device_type,
      mode: deviceQc.modeLeft,
      volume: {
        volumeIncrease: deviceQc.volumeIncrease,
        volumeDecrease: deviceQc.volumeIncrease,
      },
      body: {
        body1: fields.body1,
        body2: fields.body2,
      },
      charging: fields.charging,
      audio: device?.is_Audio_play,
      mac: device?.mac,
      result: false,
      mic: device?.isMic,
    },
    box_Contains: deviceDataStore.box_Contains ?? [],
    deviceColor: deviceDataStore.deviceColor ?? "69521eea409668adad3cf8e2",
    boxId: deviceDataStore.boxId ?? "0000000000",
    boxImage: deviceDataStore.boxImage ?? "",
    device: device?.device_type,
  };

  const windowinfo = async () => {
    if (!window?.electronAPI?.getTrackingData) {
      return null;
    }

    try {
      const data = await window.electronAPI.getTrackingData();

      dispatch(DeviceClassicMacAction(data?.[0]?.macAddress || ""));

      console.log("data", data[0].macAddress);

      return data;
    } catch (error) {
      console.error("Failed to read tracking data", error);
      return null;
    }
  };

  const resetDeviceTimer = useCallback(
    () => dispatch(resetHearNuTimer(LISTENING_SIDE.LEFT, BLE_STORE.deviceObj)),
    [dispatch],
  );

  const handleProceedWithVersionMismatch = async () => {
    setIsVersionMismatchDialogOpen(false);
    try {
      await resetDeviceTimer();
      setIsDeviceReady(true);
    } catch (error) {
      console.error("Failed to initialize HearNu OSSEA device", error);
      dispatch(
        callSnackBar(
          "Could not initialize the HearNu device.",
          SNACK_BAR_VARIETNS.error,
        ),
      );
    }
  };

  const handleCancelVersionMismatch = () => {
    setIsVersionMismatchDialogOpen(false);
    dispatch(
      callSnackBar(
        "HearNu device testing was not started because the firmware version did not match.",
        SNACK_BAR_VARIETNS.warning,
      ),
    );
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      // if (user?.data?._id) {
      const trackingData = await windowinfo();
      // }
    };

    load();

    const initializeDevice = async () => {
      try {
        const versionBytes = await dispatch(
          getHearNuOsseaVersion(LISTENING_SIDE.LEFT, BLE_STORE.deviceObj),
        );
        if (cancelled) return;

        const version = new TextDecoder()
          .decode(versionBytes)
          .replace(/\0/g, "")
          .trim();
        setDetectedFirmwareVersion(version);

        if (version === REQUIRED_HEARNU_OSSEA_VERSION) {
          dispatch(
            callSnackBar(
              `Version checked: ${version} is up to date.`,
              SNACK_BAR_VARIETNS.suceess,
            ),
          );
          await resetDeviceTimer();
          if (!cancelled) setIsDeviceReady(true);
        } else {
          setIsVersionMismatchDialogOpen(true);
        }
      } catch (error) {
        console.error("Failed to initialize HearNu OSSEA device", error);
        if (!cancelled) {
          dispatch(
            callSnackBar(
              "Could not read the HearNu firmware version.",
              SNACK_BAR_VARIETNS.error,
            ),
          );
        }
      }
    };

    initializeDevice();

    return () => {
      cancelled = true;
    };
  }, [dispatch, resetDeviceTimer]);
  const onSubmit = async (e) => {
    e?.preventDefault();
    dispatch(
      callApiAction(
        async () => await createDeviceQcApi(data),
        async (response) => {
          dispatch(
            callSnackBar("Device QC Rejected", SNACK_BAR_VARIETNS.warning),
          );
          dispatch(resetDeviceDataStore(true));
          dispatch(closeModal("deviceAudioMicCheck"));
          dispatch(closeModal("rejectDeviceQc"));
          BLE_STORE.BTEdisconnect = true;
        },
        (err) => {
          console.log("first", err);
        },
      ),
    );
  };

  const onRejectClick = (e) => {
    e?.preventDefault();
    dispatch(
      openModal(
        <MessageDilog
          title="Reject QC"
          message="Are you sure you want to reject this device QC?"
          onSubmit={(e) => onSubmit(e)}
          confirmText="Reject"
          modalId="rejectDeviceQc"
        />,
        "sm",
        false,
        "rejectDeviceQc",
      ),
    );
  };

  // useEffect(() => {
  //   let timer;
  //   if (deviceQc.volumeIncrease) {
  //     return;
  //   }
  //   if (step === 1 && !BLE_STORE.BTEdisconnect) {
  //     timer = setTimeout(() => {
  //       dispatch(getHearNuVolume(LISTENING_SIDE.LEFT, BLE_STORE.deviceObj));
  //     }, 1000);
  //   }

  //   return () => {
  //     if (timer) clearTimeout(timer);
  //   };
  // }, [step, deviceQc]);
  return (
    <CustomDialog
      // err={fields?.err}
      title="HearNu QC Checklist"
      id="deviceAudioMicCheck"
      onSubmit={(e) => (step === 1 ? Submit(e) : handleNext(e))}
      onClose={() => {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        dispatch(closeModal("deviceAudioMicCheck"));
        dispatch(resetDeviceDataStore(true));
        dispatch(CloseDeviceDataStore());
        BLE_STORE.BTEdisconnect = true;
      }}
      onReject={(e) => {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        onRejectClick(e);
      }}
      isReject={true}
      closeText={step === 2 ? null : "Reject Qc"}
      confirmText={step === 2 ? (isUpdate ? "Update" : "Finish") : "Next"}
      disabledSubmit={!isDeviceReady || (isUpdate ? false : disableNext())}
    >
      <Box
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-around",
          bgcolor: "background.default",
        }}
      >
        <Box
          display={"flex"}
          flexDirection={"column"}
          alignItems={"center"}
          justifyContent={"center"}
        >
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Device Connected{" "}
            <img
              src={bluetoothIcon}
              alt="Bluetooth Icon"
              style={{ marginLeft: 8 }}
            />
          </Typography>

          <Typography variant="h5" sx={{ color: "#DDD" }}>
            {deviceTitle}
          </Typography>

          <Typography variant="h6">{device?.mac}</Typography>
        </Box>

        {step === 0 && (
          <>
            <Box width="95%" ml={6} mb={4}>
              <Typography variant="h3" fontWeight={700} mb={2}>
                Volume Check
              </Typography>
            </Box>
            <ButtonGroup sx={{ width: "100%", mb: 2 }}>
              <ButtonComponentsUi
                onSubmit={() => dispatch(ChangeButtonSide(LISTENING_SIDE.LEFT))}
                ButtonGroup
                STATUSWiseData={device?.device_side === LISTENING_SIDE.LEFT}
                Title={"LEFT SIDE"}
              />
              <ButtonComponentsUi
                onSubmit={() =>
                  dispatch(ChangeButtonSide(LISTENING_SIDE.RIGHT))
                }
                ButtonGroup
                STATUSWiseData={device?.device_side === LISTENING_SIDE.RIGHT}
                Title={"RIGHT SIDE"}
              />
            </ButtonGroup>
            <StepCard
              isChecked={true}
              checked={volumeIncreasecheck}
              title={
                volumeIncreasecheck
                  ? "Volume Level Increased"
                  : "Increase Volume"
              }
            />
            <StepCard
              isChecked={true}
              checked={volumeDecreasecheck}
              title={
                volumeDecreasecheck
                  ? "Volume Level Decreased"
                  : "Decrease Volume"
              }
            />
          </>
        )}

        {step === 1 && (
          <Grid container>
            <Grid item xs={12} md={5.9} mt={2} pr={2}>
              <Box>
                <AudioCheckSafeBudsUi
                  isPlaying={isPlaying}
                  setIsPlaying={setIsPlaying}
                  audioRef={audioRef}
                  // NotuseEffect={false}
                />
              </Box>
              <Divider />
              <Box mt={2} pr={2}>
                <SafeBudsBodyCheck setFields={setFields} fields={fields} />
              </Box>
            </Grid>
            <Divider orientation="vertical" flexItem />
            <Grid item xs={12} md={5.9} mt={2} p={2}>
              <MicCheckUiSafeBudsUi
                isPlaying={isPlaying}
                setIsPlaying={setIsPlaying}
                audioRef={audioRef}
              />{" "}
            </Grid>
          </Grid>
        )}
      </Box>
      <Dialog
        open={isVersionMismatchDialogOpen}
        onClose={handleCancelVersionMismatch}
        aria-labelledby="hearnu-version-mismatch-title"
      >
        <DialogTitle id="hearnu-version-mismatch-title">
          Firmware version mismatch
        </DialogTitle>
        <DialogContent>
          <Typography>
            Expected version {REQUIRED_HEARNU_OSSEA_VERSION}, but found{" "}
            {detectedFirmwareVersion || "unknown"}. Are you sure you want to
            proceed ahead?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelVersionMismatch}>Cancel</Button>
          <Button
            onClick={handleProceedWithVersionMismatch}
            variant="contained"
          >
            Proceed
          </Button>
        </DialogActions>
      </Dialog>
    </CustomDialog>
  );
};

export default HearNuOsseaDeviceTesting;
