import paramiko
import sys

def run_ssh_command(host, user, password, commands):
    try:
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        client.connect(hostname=host, username=user, password=password, timeout=10)
        
        for command in commands:
            print(f"Executing: {command}")
            stdin, stdout, stderr = client.exec_command(command)
            out = stdout.read().decode().strip()
            err = stderr.read().decode().strip()
            if out:
                print(f"STDOUT: {out}")
            if err:
                print(f"STDERR: {err}")
                
        client.close()
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    commands = [
        "ufw allow 8080",
        "ufw allow 80",
        "ufw allow 443",
        "ufw allow 8443",
        "ufw reload",
        "iptables -I INPUT -p tcp --dport 8080 -j ACCEPT",
        "netfilter-persistent save || true",
        "docker ps"
    ]
    run_ssh_command("2.24.217.196", "root", "Rodrigoorlando297#", commands)
