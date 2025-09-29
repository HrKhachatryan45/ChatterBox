from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization
import base64

# Generate EC key pair (P-256 / SECP256R1)
private_key = ec.generate_private_key(ec.SECP256R1())

# Get public key
public_key = private_key.public_key()

# Export public key as raw uncompressed bytes (for browser)
public_key_bytes = public_key.public_bytes(
    encoding=serialization.Encoding.X962,
    format=serialization.PublicFormat.UncompressedPoint
)

# Export private key as raw bytes (for server signing)
private_key_bytes = private_key.private_numbers().private_value.to_bytes(32, 'big')

# Convert to URL-safe base64
public_key_b64 = base64.urlsafe_b64encode(public_key_bytes).decode('utf-8').rstrip("=")
private_key_b64 = base64.urlsafe_b64encode(private_key_bytes).decode('utf-8').rstrip("=")

print("VAPID PUBLIC KEY (browser):", public_key_b64)
print("VAPID PRIVATE KEY (server):", private_key_b64)
