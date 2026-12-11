"""Akku (PiSugar): Einrichtung über pisugar-server, ohne echten Dienst."""
import asyncio

from lauschbox import battery as b


def test_einrichtung_schaltet_sauberes_ausschalten_ein(monkeypatch):
    sent = []
    answers = {"get safe_shutdown_level": "5", "get soft_poweroff": "false"}

    async def ask(cmd, timeout=3):
        sent.append(cmd)
        return answers.get(cmd, "done")

    async def synced():
        return True

    monkeypatch.setattr(b, "ask", ask)
    monkeypatch.setattr(b, "_ntp_synced", synced)
    asyncio.run(b.Battery(lambda: None)._setup())
    assert sent[-2:] == [f"set_soft_poweroff_shell {b.POWEROFF_SHELL}", "set_soft_poweroff true"]

    sent.clear()
    answers["get soft_poweroff"] = "true"  # schon an: nichts überschreiben
    asyncio.run(b.Battery(lambda: None)._setup())
    assert not any(c.startswith("set_") for c in sent)
