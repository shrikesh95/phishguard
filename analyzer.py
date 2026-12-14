
from urllib.parse import urlsplit
import ipaddress
import re


def analyze_url(url):
    findings = []
    score = 0

    url = url.strip()

    if not url:
        return {
            "score": 0,
            "risk": "Invalid",
            "findings": ["Please enter a URL."]
        }

    if len(url) > 2048:
        return {
            "score": 0,
            "risk": "Invalid",
            "findings": ["URL exceeds the allowed length."]
        }

    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url

    try:
        parsed = urlsplit(url)
        hostname = parsed.hostname

        if not hostname:
            raise ValueError("Missing hostname")

        # Check HTTPS
        if parsed.scheme != "https":
            findings.append("URL does not use HTTPS")
            score += 15

        # Check IP address
        try:
            ipaddress.ip_address(hostname)
            findings.append("Uses an IP address instead of a domain")
            score += 25
        except ValueError:
            pass

        # Check @ symbol
        if "@" in parsed.netloc:
            findings.append("Contains a suspicious @ symbol")
            score += 25

        # Check URL length
        if len(url) > 100:
            findings.append("Unusually long URL")
            score += 10

        # Check excessive hyphens
        if hostname.count("-") >= 3:
            findings.append("Domain contains multiple hyphens")
            score += 10

        # Check excessive subdomains
        if len(hostname.split(".")) >= 5:
            findings.append("Contains many subdomains")
            score += 15

        if not findings:
            findings.append("No basic suspicious patterns detected")

    except ValueError:
        return {
            "score": 0,
            "risk": "Invalid",
            "findings": ["Invalid URL structure"]
        }

    score = min(score, 100)

    if score >= 50:
        risk = "High"
    elif score >= 20:
        risk = "Medium"
    else:
        risk = "Low"

    return {
        "score": score,
        "risk": risk,
        "findings": findings
    }

def analyze_email(email_text):
    findings = []
    score = 0
    urls = re.findall(r'https?://[^\s]+|www\.[^\s]+', email_text, re.I)

    if urls:
        findings.append(f"Email contains {len(urls)} link(s)")
        score += 10

    if len(urls) > 1:
        findings.append("Multiple links detected")
        score += 10

    for url in urls:
        clean_url = url.rstrip(".,!?;:)")

        if clean_url.lower().startswith(("http://", "www.")):
            findings.append("Link does not explicitly use HTTPS")
            score += 10

        if re.search(r'https?://\d{1,3}(?:\.\d{1,3}){3}', clean_url):
            findings.append("Link uses an IP address instead of a domain")
            score += 25

    text = email_text.lower()

    if not text.strip():
        return {
            "score": 0,
            "risk": "Invalid",
            "findings": ["Please enter email content."]
        }

    urgent_words = [
    "urgent",
    "immediately",
    "account suspended",
    "act now",
    "verify your account",
    "final warning",
    "within 24 hours",
    "your account will be blocked"
]

    for word in urgent_words:
        if word in text:
            findings.append(f"Urgent language detected: {word}")
            score += 15

    sensitive_words = [
        "password", "bank details", "credit card",
        "otp", "login credentials"
    ]

    for word in sensitive_words:
        if word in text:
            findings.append(f"Sensitive information requested: {word}")
            score += 20

    suspicious_phrases = [
    "click here",
    "claim your prize",
    "you have won",
    "limited time offer",
    "account suspension",
    "security alert",
    "unusual activity",
    "confirm your identity"
]

    for phrase in suspicious_phrases:
        if phrase in text:
            findings.append(f"Suspicious phrase detected: {phrase}")
            score += 15

    if "http://" in text:
        findings.append("Email contains a non-secure HTTP link")
        score += 10

    score = min(score, 100)

    if score >= 50:
        risk = "High"
    elif score >= 20:
        risk = "Medium"
    else:
        risk = "Low"

    if not findings:
        findings.append("No basic suspicious patterns detected")

    return {
        "score": score,
        "risk": risk,
        "findings": findings
    }
