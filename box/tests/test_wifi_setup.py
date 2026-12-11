"""WLAN-Einrichtung per Bluetooth (Improv): Pakete und Freigabe, ohne echtes Bluetooth."""
import asyncio

import pytest

from lauschbox import wifi_setup as w


def test_paket_hin_und_zurueck():
    packet = w.rpc_packet(w.WIFI_SETTINGS, ["Heimnetz", "geheim äöü"])
    assert w.parse_rpc(packet) == (w.WIFI_SETTINGS, ["Heimnetz", "geheim äöü"])
    with pytest.raises(ValueError):
        w.parse_rpc(packet[:-1] + bytes([packet[-1] ^ 1]))  # falsche Prüfsumme
    with pytest.raises(ValueError):
        w.parse_rpc(bytes([1, 5, 9, 0]))  # Länge passt nicht


def test_verbinden_liefert_adresse():
    async def go():
        tried = []

        async def connect(ssid, password):
            tried.append((ssid, password))
            return True

        setup = w.WifiSetup(8080, connect=connect, ip=lambda: "192.168.1.7")
        await setup.handle_rpc(w.rpc_packet(w.WIFI_SETTINGS, ["Heimnetz", "geheim"]))
        assert tried == [("Heimnetz", "geheim")] and setup.state == w.PROVISIONED
        assert w.parse_rpc(setup.result) == (w.WIFI_SETTINGS, ["http://192.168.1.7:8080"])
        await setup.handle_rpc(bytes([7, 0, 7]))
        assert setup.error == w.UNKNOWN_RPC

    asyncio.run(go())


def test_falsches_passwort_bleibt_freigegeben():
    async def go():
        async def connect(ssid, password):
            return False

        setup = w.WifiSetup(8080, connect=connect, ip=lambda: None)
        await setup.handle_rpc(w.rpc_packet(w.WIFI_SETTINGS, ["Heimnetz", "falsch"]))
        assert setup.state == w.AUTHORIZED and setup.error == w.UNABLE_TO_CONNECT  # nochmal versuchen geht

    asyncio.run(go())


def test_bluetooth_fehler_wird_gemeldet(monkeypatch):
    async def go():
        async def kaputt(setup, loop):
            raise RuntimeError("kein Adapter")

        monkeypatch.setattr(w, "_start_ble", kaputt)
        msgs = []
        setup = w.WifiSetup(8080, on_fail=msgs.append)
        task = asyncio.create_task(w.run(setup))
        setup.toggle()
        await asyncio.sleep(0.05)
        task.cancel()
        assert len(msgs) == 1 and "kein Adapter" in msgs[0] and not setup.active

    asyncio.run(go())
