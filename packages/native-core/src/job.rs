//! Windows Job Object integration: kill the whole compiler/tool process tree on cancellation
//! and enforce a best-effort process memory cap. This is educational execution, not a jail.

#[cfg(not(windows))]
pub struct ProcessGuard;

#[cfg(not(windows))]
pub fn assign(_pid: u32, _memory_limit_mb: Option<u64>) -> Result<ProcessGuard, String> {
    Ok(ProcessGuard)
}

#[cfg(windows)]
pub struct ProcessGuard {
    handle: windows_sys::Win32::Foundation::HANDLE,
}

// The job handle is owned by exactly one execution future; Windows handles are
// process-wide, so moving it between threads is safe.
#[cfg(windows)]
unsafe impl Send for ProcessGuard {}

#[cfg(windows)]
impl Drop for ProcessGuard {
    fn drop(&mut self) {
        unsafe { windows_sys::Win32::Foundation::CloseHandle(self.handle) };
    }
}

#[cfg(windows)]
pub fn assign(pid: u32, memory_limit_mb: Option<u64>) -> Result<ProcessGuard, String> {
    use windows_sys::Win32::Foundation::{CloseHandle, FALSE, HANDLE};
    use windows_sys::Win32::System::JobObjects::{
        AssignProcessToJobObject, CreateJobObjectW, SetInformationJobObject,
        JobObjectExtendedLimitInformation, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
        JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE, JOB_OBJECT_LIMIT_PROCESS_MEMORY,
    };
    use windows_sys::Win32::System::Threading::{OpenProcess, PROCESS_SET_QUOTA, PROCESS_TERMINATE};

    const PROCESS_QUERY_LIMITED_INFORMATION: u32 = 0x1000;

    unsafe {
        let process: HANDLE = OpenProcess(
            PROCESS_SET_QUOTA | PROCESS_TERMINATE | PROCESS_QUERY_LIMITED_INFORMATION,
            FALSE,
            pid,
        );
        if process.is_null() {
            return Err(format!("OpenProcess({pid}) failed"));
        }
        let job = CreateJobObjectW(std::ptr::null(), std::ptr::null());
        if job.is_null() {
            CloseHandle(process);
            return Err("CreateJobObjectW failed".into());
        }
        let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        if let Some(mb) = memory_limit_mb {
            info.ProcessMemoryLimit = (mb.saturating_mul(1024 * 1024)) as usize;
            info.BasicLimitInformation.LimitFlags |= JOB_OBJECT_LIMIT_PROCESS_MEMORY;
        }
        let size = std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32;
        let ok = SetInformationJobObject(
            job,
            JobObjectExtendedLimitInformation,
            &info as *const _ as *const std::ffi::c_void,
            size,
        );
        let assigned = ok != FALSE && AssignProcessToJobObject(job, process) != FALSE;
        CloseHandle(process);
        if !assigned {
            CloseHandle(job);
            return Err("could not assign process to job object".into());
        }
        Ok(ProcessGuard { handle: job })
    }
}
