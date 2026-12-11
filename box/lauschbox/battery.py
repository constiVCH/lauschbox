"""Akku über den PiSugar 3 Air: Ladestand, lädt/Netz und Uhrzeit (RTC) über pisugar-server (TCP 8423).

pisugar-server läuft als eigener Dienst (install.sh) und spricht ein Zeilenprotokoll: „get battery“ → „battery: 87.5“.
Fehlt der Dienst oder der PiSugar, meldet status() das, und der Rest der Box läuft normal weiter.
"""
from __future__ import annotations

import asyncio
import logging
import shutil

from .hardware import Part

log = logging.getLogger(__name__)

HOST, PORT = "127.0.0.1", 8423
POLL_S = 2  # Ladekabel soll sofort sichtbar sein; drei Anfragen an einen lokalen Dienst kosten fast nichts
LOW = 15  # Prozent: eine LED blinkt rot (docs/konzept.md)
SHUTDOWN_LEVEL = 5  # Prozent: pisugar-server fährt den Pi sauber herunter, falls noch nichts eingestellt ist
POWEROFF_SHELL = "shutdown --poweroff 0"  # pisugar-server läuft als root


async def ask(cmd: str, timeout: float = 3) -> str:
    """Einen Befehl an pisugar-server schicken, den Wert hinter „name:“ zurückgeben."""
    reader, writer = await asyncio.wait_for(asyncio.open_connection(HOST, PORT), timeout)
    try:
        writer.write(cmd.encode() + b"\n")
        await writer.drain()
        line = (await asyncio.wait_for(reader.readline(), timeout)).decode().strip()
    finally:
        writer.close()
    return parse(line)


def parse(line: str) -> str:
    if ":" not in line:
        raise ValueError(f"unerwartete Antwort: {line!r}")
    return line.split(":", 1)[1].strip()


class Battery(Part):
    def __init__(self, on_change):
        super().__init__("battery")
        self.on_change = on_change
        self.level: float | None = None
        self.charging = False
        self.plugged = False
        self._rtc_saved = False

    def start(self) -> None:
        pass  # verbindet sich in run(); retry_parts soll hier nichts tun

    def state(self) -> dict | None:
        if self.level is None:
            return None
        return {"level": round(self.level), "charging": self.charging, "plugged": self.plugged, "low": self.low}

    @property
    def low(self) -> bool:
        return self.level is not None and self.level < LOW and not self.plugged

    async def _read(self) -> None:
        self.level = float(await ask("get battery"))
        self.charging = (await ask("get battery_charging")) == "true"
        self.plugged = (await ask("get battery_power_plugged")) == "true"

    async def _setup(self) -> None:
        # Uhrzeit: Ohne Internet weiß der Pi nach dem Booten nicht, wie spät es ist (Schlafenszeit!)
        if not await _ntp_synced():
            await ask("rtc_rtc2pi")
            log.info("Uhrzeit aus der RTC des PiSugar gesetzt")
        if float(await ask("get safe_shutdown_level")) <= 0:
            await ask(f"set_safe_shutdown_level {SHUTDOWN_LEVEL}")
            log.info("Sicheres Herunterfahren bei %d %% eingestellt", SHUTDOWN_LEVEL)
        # Taste am PiSugar (oder ein Taster parallel dazu) lang drücken: erst sauber herunterfahren, dann Strom aus
        if await ask("get soft_poweroff") != "true":
            await ask(f"set_soft_poweroff_shell {POWEROFF_SHELL}")
            await ask("set_soft_poweroff true")
            log.info("Ausschalten per Taste fährt den Pi jetzt sauber herunter")

    async def run(self) -> None:
        set_up = False
        while True:
            try:
                if not set_up:
                    await self._setup()
                    set_up = True
                before = self.state()
                await self._read()
                self.ok, self.detail = True, f"PiSugar: {self.level:.0f} %" + (", lädt" if self.charging else "")
                if not self._rtc_saved and await _ntp_synced():
                    await ask("rtc_pi2rtc")  # RTC mit der Internetzeit nachstellen
                    self._rtc_saved = True
                if self.state() != before:
                    self.on_change()
            except asyncio.CancelledError:
                raise
            except Exception as e:  # noqa: BLE001
                was = self.ok or self.level is not None
                self.ok, self.level = False, None
                self.detail = f"pisugar-server nicht erreichbar ({type(e).__name__}: {e})"
                if was:
                    log.warning("Akku: %s", self.detail)
                    self.on_change()
            await asyncio.sleep(POLL_S)


async def _ntp_synced() -> bool:
    if not shutil.which("timedatectl"):
        return False
    proc = await asyncio.create_subprocess_exec("timedatectl", "show", "-p", "NTPSynchronized", "--value", stdout=asyncio.subprocess.PIPE)
    out, _ = await proc.communicate()
    return out.decode().strip() == "yes"
