interface IDCardProps {
    firstName: string;
}

function IDCard(props: IDCardProps) {
    return <div style={ {border: '1px solid black'} }>
        <h3>ID Card</h3>
        <p>First name: <span>{props.firstName}</span></p>
    </div>;
}

function App() {
    return <div>
        <IDCard firstName="Babbage"></IDCard>
        <IDCard firstName="Ada"></IDCard>
    </div>;
}
