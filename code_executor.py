import subprocess
import sys


MAX_OUTPUT = 12000
TIMEOUT_SECONDS = 10


def execute_python(code):
    if not code or not code.strip():
        return {
            "success": False,
            "output": "No Python code was provided."
        }

    try:
        result = subprocess.run(
            [sys.executable, "-c", code],
            cwd="files",
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS
        )

        output = result.stdout.strip()
        error = result.stderr.strip()

        if len(output) > MAX_OUTPUT:
            output = output[:MAX_OUTPUT] + "\n...[output truncated]"

        if len(error) > MAX_OUTPUT:
            error = error[:MAX_OUTPUT] + "\n...[error truncated]"

        if result.returncode == 0:
            return {
                "success": True,
                "output": output or "(No output)"
            }

        return {
            "success": False,
            "output": error or "Python execution failed."
        }

    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "output": f"Execution timed out after {TIMEOUT_SECONDS} seconds."
        }

    except Exception as e:
        return {
            "success": False,
            "output": str(e)
        }


if __name__ == "__main__":
    test_code = 'print("VOLVOX code execution works!")'
    result = execute_python(test_code)

    print(result["output"])