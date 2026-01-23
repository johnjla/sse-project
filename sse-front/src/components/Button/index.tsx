import type { ButtonHTMLAttributes } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
	onClick?: () => void;
	children: React.ReactNode;
}

export const Button = ({ onClick, children, ...props }: Props) => {
	return (
		<button className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded"
			onClick={onClick} {...props}>
			{children}
		</button>
	);
};