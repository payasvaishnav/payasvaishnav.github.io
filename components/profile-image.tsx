import Image from "next/image";

export default function ProfileImage() {
  return (
    <Image
      className="profile-image"
      src="/profile.jpg"
      alt="Payas Vaishnav"
      width={1500}
      height={450}
    />
  );
}
