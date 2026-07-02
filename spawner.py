import frida
import sys
import time
import threading

def on_message(msg, data):
    print(msg)

print("spanwer loaded")

device = frida.get_usb_device(timeout = 3)

known_pids = set(p.pid for p in device.enumerate_processes())
print("watching for target process")


def try_attach(pid, retries = 15, delay = 0.5):
    for i in range(retries):
        try:
            session = device.attach(pid)
            with open("_script.js", "r", encoding = "utf-8") as f:
                script = session.create_script(f.read())
            script.on("message", on_message)
            script.load()
            print("script loaded successfully")
            return
        except Exception as e:
            print(f"fail {i+1}: {e}")
            time.sleep(delay)
        print("failed to attach")


def watch():
    while True:
        time.sleep(0.2)
        current = device.enumerate_processes()
        for p in current:
            if p.pid not in known_pids and "마피아" in p.name:
                print("target process detected")
                known_pids.add(p.pid)
                threading.Thread(
                    target = try_attach, args = (p.pid,), daemon = True
                ).start()

threading.Thread(target = watch, daemon = True).start()
sys.stdin.read()

