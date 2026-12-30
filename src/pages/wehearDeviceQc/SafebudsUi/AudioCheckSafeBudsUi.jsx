import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import StepCard from "../../../components/StepCard";
import { Box, Button, Checkbox, Typography } from "@mui/material";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import {
  FetchVolumeSafebudsDevice,
  getHearNuManualOsseaMode,
} from "../../../store/actions/deviceQcAction";
import audioUrl from "../../../assets/images/slow_instrumental.mp3";
import { DeviceIsAudioCheck } from "../../../store/actions/deviceDataAction";
import { DEVICES } from "../../../utils/constants";

const AudioCheckSafeBudsUi = ({
  setIsPlaying,
  audioRef,
  NotuseEffect = true,
}) => {
  const dispatch = useDispatch();
  const { device, deviceQc } = useSelector((state) => state);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isModeChecked, setIsModeChecked] = useState(
    Boolean(device.is_mode_check),
  );

  useEffect(() => {
    setIsModeChecked(Boolean(device.is_mode_check));
  }, [device.is_mode_check]);

  const handlePlayPause = () => {
    if (!audioRef.current) return;

    if (isAudioPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch((err) => {
        console.error("Audio play failed:", err);
      });
    }
  };

  const handleAudioCheckChange = (event) => {
    dispatch(DeviceIsAudioCheck(event.target.checked));
  };

  const completeOsseaModeCheck = useCallback(() => {
    setIsModeChecked(true);
    dispatch(getHearNuManualOsseaMode(true));
  }, [dispatch]);

  useEffect(() => {
    const audio = new Audio(audioUrl);
    audio.loop = true;
    audio.volume = 1;
    const syncPlaybackState = () => {
      const playing = !audio.paused;
      setIsAudioPlaying(playing);
      setIsPlaying(playing);

      if (
        device.device_type === DEVICES.HEAR_NU_OSSEA &&
        navigator.mediaSession
      ) {
        navigator.mediaSession.playbackState = playing ? "playing" : "paused";
      }
    };
    audio.addEventListener("play", syncPlaybackState);
    audio.addEventListener("pause", syncPlaybackState);
    audioRef.current = audio;

    return () => {
      audio.removeEventListener("play", syncPlaybackState);
      audio.removeEventListener("pause", syncPlaybackState);
      audio.pause();
      audioRef.current = null;
    };
  }, [audioRef, device.device_type, setIsPlaying]);

  useEffect(() => {
    if (device.device_type !== DEVICES.HEAR_NU_OSSEA) return;

    const mediaSession = navigator.mediaSession;
    if (!mediaSession || typeof mediaSession.setActionHandler !== "function") {
      return;
    }

    const handlePlay = () => {
      audioRef.current?.play().catch((err) => {
        console.error("Audio play failed:", err);
      });
    };

    const handlePause = () => {
      if (!audioRef.current) return;

      audioRef.current.pause();
      completeOsseaModeCheck();
    };

    mediaSession.setActionHandler("play", handlePlay);
    mediaSession.setActionHandler("pause", handlePause);

    return () => {
      mediaSession.setActionHandler("play", null);
      mediaSession.setActionHandler("pause", null);
    };
  }, [
    audioRef,
    completeOsseaModeCheck,
    device.device_type,
  ]);

  useEffect(() => {
    if (!NotuseEffect) return;
    if (deviceQc.volumeIncrease) return;
    const interval = setInterval(async () => {
      dispatch(FetchVolumeSafebudsDevice(device.device_type));
    }, 1500);

    return () => clearInterval(interval);
  }, [deviceQc.volumeIncrease, NotuseEffect]);
  return (
    <Box>
      <Box>
        <Typography variant="h3" fontWeight={700} mb={2}>
          Audio Check
        </Typography>
      </Box>
      <StepCard
        isChecked={true}
        title="Audio Check"
        subtitle="Test device audio output from receiver"
        checked={device.is_Audio_play}
        action={
          <Box display="flex" alignItems="center" gap={1}>
            <Checkbox
              checked={Boolean(device.is_Audio_play)}
              onChange={handleAudioCheckChange}
              inputProps={{ "aria-label": "manual audio check" }}
            />
            <Button
              variant="contained"
              onClick={handlePlayPause}
              startIcon={isAudioPlaying ? <PauseIcon /> : <PlayArrowIcon />}
              sx={{
                bgcolor: "#0d5966",
                borderRadius: "25%",
                height: "6vh",
              }}
            />
          </Box>
        }
      />

      {device.device_type === DEVICES.HEAR_NU_OSSEA && (
        <StepCard
          isChecked={true}
          title="Mode Check"
          subtitle="Checked automatically when the device pauses audio"
          checked={isModeChecked}
          action={
            <Box display="flex" alignItems="center" gap={1}>
              <Checkbox
                checked={isModeChecked}
                disabled
                inputProps={{ "aria-label": "automatic mode check" }}
              />
            </Box>
          }
        />
      )}
      <StepCard
        isChecked={true}
        checked={
          device.device_type === DEVICES.HEAR_NU_PRO ||
          device.device_type === DEVICES.HEAR_NU_OSSEA
            ? deviceQc.volumeDecrease && deviceQc.volumeIncrease
            : deviceQc.volumeIncrease
        }
        title={"Volume Level check"}
      />
    </Box>
  );
};

export default AudioCheckSafeBudsUi;
