import React from 'react'
import './TimeLine.css'

function TimeLine(props) {

  const { chartTitle } = props;
  const { setTimeLineButtonActiveClick } = props;
  const { activeButton } = props;
  const { setActiveButton } = props;

  const ranges = ['1', 'D', 'W', 'M', 'Y'];
  const handleButtonClick = index => {
    setTimeLineButtonActiveClick(ranges[index - 1]);
    setActiveButton(index);
  };

  return (
    <div className="timeline__container">
      <div className="timeline__buttons__container">

        {activeButton === 1 && <div className="timeline__button active" onClick={() => handleButtonClick(1)}>1m</div>}
        {activeButton !== 1 && <div className="timeline__button" onClick={() => handleButtonClick(1)}>1m</div>}

        {activeButton === 2 && <div className="timeline__button active" onClick={() => handleButtonClick(2)}>1D</div>}
        {activeButton !== 2 && <div className="timeline__button" onClick={() => handleButtonClick(2)}>1D</div>}

        {activeButton === 3 && <div className="timeline__button active" onClick={() => handleButtonClick(3)}>1W</div>}
        {activeButton !== 3 && <div className="timeline__button" onClick={() => handleButtonClick(3)}>1W</div>}

        {activeButton === 4 && <div className="timeline__button active" onClick={() => handleButtonClick(4)}>1M</div>}
        {activeButton !== 4 && <div className="timeline__button" onClick={() => handleButtonClick(4)}>1M</div>}

        {activeButton === 5 && <div className="timeline__button active" onClick={() => handleButtonClick(5)}>1Y</div>}
        {activeButton !== 5 && <div className="timeline__button" onClick={() => handleButtonClick(5)}>1Y</div>}
      
      </div>
        <div className='chart_title'>
          <h2>{chartTitle}</h2>
        </div>
    </div>
  )
}

export default TimeLine