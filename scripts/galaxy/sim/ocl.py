"""Small OpenCL binding (ctypes only): uses the graphics driver's own compiler, nothing to install."""
import ctypes as C
import numpy as np

cl = C.CDLL("OpenCL.dll" if __import__("os").name == "nt" else "libOpenCL.so.1")
for f in ("clCreateContext", "clCreateCommandQueue", "clCreateProgramWithSource", "clCreateKernel", "clCreateBuffer"):
    getattr(cl, f).restype = C.c_void_p
V, SZ = C.c_void_p, C.c_size_t


def check(err, what):
    if err: raise RuntimeError(f"OpenCL error {err} in {what}")


class Local:
    """work-group memory, in bytes"""
    def __init__(self, n): self.n = n


class Buf:
    def __init__(self, dev, n, dtype, comps=1):
        self.dtype, self.shape = np.dtype(dtype), (n, comps) if comps > 1 else (n,)
        self.bytes = int(n) * comps * self.dtype.itemsize
        e = C.c_int(); self.h = V(cl.clCreateBuffer(dev.ctx, C.c_ulonglong(1), SZ(self.bytes), None, C.byref(e))); check(e.value, f"buffer of {self.bytes / 1e6:.0f} MB")

    def free(self):
        if self.h: cl.clReleaseMemObject(self.h); self.h = None


class Device:
    def __init__(self, prefer="NVIDIA"):
        n = C.c_uint(); cl.clGetPlatformIDs(0, None, C.byref(n)); ps = (V * n.value)(); cl.clGetPlatformIDs(n, ps, None)
        found = []
        for p in ps:
            d, m = (V * 8)(), C.c_uint()
            if cl.clGetDeviceIDs(V(p), C.c_ulonglong(4), 8, d, C.byref(m)): continue
            for x in d[:m.value]:
                b = C.create_string_buffer(256); cl.clGetDeviceInfo(V(x), 0x102B, 256, b, None); found.append((b.value.decode(), x))
        self.name, dev = next((f for f in found if prefer in f[0]), found[0]); self.dev = V(dev)
        e = C.c_int(); arr = (V * 1)(self.dev)
        self.ctx = V(cl.clCreateContext(None, 1, arr, None, None, C.byref(e))); check(e.value, "context")
        self.q = V(cl.clCreateCommandQueue(self.ctx, self.dev, C.c_ulonglong(0), C.byref(e))); check(e.value, "queue")

    def build(self, src, **defs):
        e = C.c_int(); s = C.c_char_p(src.encode())
        self.prog = V(cl.clCreateProgramWithSource(self.ctx, 1, C.byref(s), None, C.byref(e))); check(e.value, "source")
        opt = "-cl-mad-enable -cl-single-precision-constant " + " ".join(f"-D{k}={v}" for k, v in defs.items())
        r = cl.clBuildProgram(self.prog, 1, (V * 1)(self.dev), opt.encode(), None, None)
        if r:
            b = C.create_string_buffer(40000); cl.clGetProgramBuildInfo(self.prog, self.dev, 0x1183, SZ(40000), b, None)
            raise RuntimeError(b.value.decode(errors="replace")[:6000])
        self.k = {}

    def run(self, name, size, *args, local=None):
        if name not in self.k:
            e = C.c_int(); self.k[name] = V(cl.clCreateKernel(self.prog, name.encode(), C.byref(e))); check(e.value, "kernel " + name)
        k = self.k[name]
        for i, a in enumerate(args):
            if isinstance(a, Local): check(cl.clSetKernelArg(k, i, SZ(a.n), None), name); continue
            v = a.h if isinstance(a, Buf) else C.c_int(a) if isinstance(a, (int, np.integer)) else C.c_float(a) if isinstance(a, (float, np.floating)) else (C.c_float * len(a))(*a)
            check(cl.clSetKernelArg(k, i, SZ(C.sizeof(v)), C.byref(v)), f"{name} argument {i}")
        size = (size,) if np.isscalar(size) else size
        g = (SZ * len(size))(*map(int, size)); l = None if local is None else (SZ * 1)(local)
        check(cl.clEnqueueNDRangeKernel(self.q, k, len(size), None, g, l, 0, None, None), name)

    def write(self, b, a):
        a = np.ascontiguousarray(a, b.dtype); assert a.nbytes <= b.bytes
        check(cl.clEnqueueWriteBuffer(self.q, b.h, 1, SZ(0), SZ(a.nbytes), a.ctypes.data_as(V), 0, None, None), "write")

    def read(self, b, n=None, start=0):
        a = np.empty(b.shape if n is None else (n, *b.shape[1:]), b.dtype)
        if a.nbytes: check(cl.clEnqueueReadBuffer(self.q, b.h, 1, SZ(start * a.itemsize * int(np.prod(b.shape[1:]))), SZ(a.nbytes), a.ctypes.data_as(V), 0, None, None), "read")
        return a

    def finish(self): check(cl.clFinish(self.q), "finish")
