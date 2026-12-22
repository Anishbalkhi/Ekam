"""Cleans the grain out of a baked picture with the denoiser that ships with Blender."""
import ctypes as C, glob, os
import numpy as np


def denoise(a, home=None):
    home = home or os.path.dirname(__import__("bpy").app.binary_path)
    d = os.path.join(home, "blender.shared"); os.add_dll_directory(d)
    L = C.CDLL(os.path.join(d, "OpenImageDenoise.dll"))
    V, S = C.c_void_p, C.c_size_t
    L.oidnNewDevice.restype = V; L.oidnNewDevice.argtypes = [C.c_int]
    L.oidnCommitDevice.argtypes = [V]; L.oidnNewFilter.restype = V; L.oidnNewFilter.argtypes = [V, C.c_char_p]
    L.oidnSetSharedFilterImage.argtypes = [V, C.c_char_p, V, C.c_int, S, S, S, S, S]
    L.oidnSetFilterBool.argtypes = [V, C.c_char_p, C.c_bool]; L.oidnCommitFilter.argtypes = [V]; L.oidnExecuteFilter.argtypes = [V]
    L.oidnGetDeviceError.restype = C.c_int; L.oidnGetDeviceError.argtypes = [V, C.POINTER(C.c_char_p)]
    L.oidnReleaseFilter.argtypes = [V]; L.oidnReleaseDevice.argtypes = [V]
    h, w, _ = a.shape; src = np.ascontiguousarray(a, np.float32).copy(); out = np.zeros_like(src)
    dev = L.oidnNewDevice(1); L.oidnCommitDevice(dev)      # 1: the processor, no graphics card needed
    f = L.oidnNewFilter(dev, b"RT")
    L.oidnSetSharedFilterImage(f, b"color", src.ctypes.data, 3, w, h, 0, 0, 0); L.oidnSetSharedFilterImage(f, b"output", out.ctypes.data, 3, w, h, 0, 0, 0)
    L.oidnSetFilterBool(f, b"hdr", True); L.oidnCommitFilter(f); L.oidnExecuteFilter(f)
    msg = C.c_char_p(); code = L.oidnGetDeviceError(dev, C.byref(msg))
    if code: raise RuntimeError(f"denoiser: {code} {msg.value}")
    L.oidnReleaseFilter(f); L.oidnReleaseDevice(dev)
    return out
